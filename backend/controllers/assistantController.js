const db = require("../config/db");

/* ==========================================================================
   MediCare Assistant
   - PRIVATE (/api/assistant/chat): answers from live data via role-gated
     lookups. Works with no AI key (keyword matching). If GROQ_API_KEY is
     set, Groq picks the lookup and phrases the answer more naturally.
   - PUBLIC (/api/assistant/public): landing-page bot. Product info ONLY -
     it has NO access to hospital data because visitors are not signed in.
   ========================================================================== */

const GROQ_KEY = process.env.GROQ_API_KEY;
// Groq retires models regularly - keep this overridable from .env so a
// decommissioned model never silently breaks the assistant again.
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
if (GROQ_KEY) console.log(`🤖 Assistant: SMART mode (Groq key found, model ${GROQ_MODEL})`);
else console.log("🤖 Assistant: BUILT-IN mode (no GROQ_API_KEY - keyword matching)");

/* Helper to get hospital_id from request (multi-tenant support) */
const getHospitalId = (req) => req.user?.hospital_id ?? null;

/* ---------------- Role groups ----------------
   "Super Admin" must appear everywhere an Admin appears, otherwise a
   Super Admin matches no lookup at all and every data question falls
   through to the general-knowledge branch. */
const R_ALL = ["Super Admin", "Admin", "Doctor", "Receptionist", "Pharmacist", "Lab Technician"];
const R_ADMIN = ["Super Admin", "Admin"];
const R_FRONT_DESK = ["Super Admin", "Admin", "Receptionist"];
const R_CLINICAL = ["Super Admin", "Admin", "Doctor", "Receptionist"];
const R_PHARMACY = ["Super Admin", "Admin", "Pharmacist"];
const R_LAB = ["Super Admin", "Admin", "Doctor", "Lab Technician"];
const R_RX = ["Super Admin", "Admin", "Doctor", "Pharmacist"];

/* The exact wording shown when a question has nothing to do with the
   hospital / this dashboard. */
const OUT_OF_SCOPE =
  "The question is from out of my Context. I can only help with hospital general information.";

/* ---------------- Symptom -> specialty -> doctor recommendation ---------------- */
// Maps common symptom words to a medical specialty. Order matters slightly -
// first match wins, so put more specific terms first where they might overlap.

const SYMPTOM_SPECIALTY_MAP = [
  { specialty: "Pulmonology", dbTerms: ["pulmon", "chest specialist", "respiratory"],
    keywords: ["cough", "lung", "breath", "asthma", "chest congestion", "pneumonia", "respiratory", "wheez"] },
  { specialty: "Cardiology", dbTerms: ["cardio", "heart"],
    keywords: ["heart", "chest pain", "palpitation", "blood pressure", "hypertension", "cardiac"] },
  { specialty: "Dermatology", dbTerms: ["dermat", "skin"],
    keywords: ["skin", "rash", "acne", "itch", "eczema"] },
  { specialty: "Orthopedics", dbTerms: ["orthop", "bone"],
    keywords: ["bone", "fracture", "joint", "back pain", "knee", "sprain", "orthopedic"] },
  { specialty: "Pediatrics", dbTerms: ["pediatr", "paediatr", "child"],
    keywords: ["child", "kid", "infant", "baby", "pediatric"] },
  { specialty: "Ophthalmology", dbTerms: ["ophthalm", "eye"],
    keywords: ["eye", "vision", "blurry"] },
  { specialty: "Dentistry", dbTerms: ["dent"],
    keywords: ["tooth", "teeth", "dental", "gum"] },
  { specialty: "Psychiatry", dbTerms: ["psychiatr", "mental health"],
    keywords: ["anxiety", "depression", "mental health", "stress", "psychiatric"] },
  { specialty: "Gastroenterology", dbTerms: ["gastro", "digestive"],
    keywords: ["stomach", "digestion", "nausea", "vomit", "diarrhea", "gastric"] },
  { specialty: "Nephrology", dbTerms: ["nephro", "kidney"],
    keywords: ["kidney", "urine", "urinary"] },
  { specialty: "Endocrinology", dbTerms: ["endocrin", "diabet", "thyroid"],
    keywords: ["diabetes", "sugar level", "thyroid", "hormone"] },
  { specialty: "Neurology", dbTerms: ["neuro"],
    keywords: ["headache", "migraine", "seizure", "numbness", "nerve"] },
  { specialty: "Gynecology", dbTerms: ["gynec", "gynaec", "obstetr"],
    keywords: ["pregnan", "gynec", "menstru", "period pain"] },
  { specialty: "General Medicine", dbTerms: ["general physician", "general medicine", "general practitioner", "physician"],
    keywords: ["fever", "cold", "flu", "general checkup", "fatigue", "weakness"] },
];

const SCHEDULE_DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function formatClockTime(t) {
  // Accepts "HH:MM:SS" or "HH:MM" and returns "9:00 AM" style
  const [hStr, mStr] = String(t).slice(0, 5).split(":");
  let h = Number(hStr);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${mStr} ${ampm}`;
}

async function recommendDoctorForSymptom(question, hospitalId) {
  const q = question.toLowerCase();

  let matchedEntry = null;
  for (const entry of SYMPTOM_SPECIALTY_MAP) {
    if (entry.keywords.some((kw) => q.includes(kw))) {
      matchedEntry = entry;
      break;
    }
  }

  let doctors = [];
  if (matchedEntry) {
    const terms = matchedEntry.dbTerms && matchedEntry.dbTerms.length
      ? matchedEntry.dbTerms
      : [matchedEntry.specialty];
    const conditions = terms.map(() => "(d.specialization LIKE ? OR dep.name LIKE ?)").join(" OR ");
    const params = [];
    for (const t of terms) params.push(`%${t}%`, `%${t}%`);

    const sql = `SELECT d.id, d.first_name, d.last_name, d.specialization, dep.name AS department_name
       FROM doctors d
       LEFT JOIN departments dep ON dep.id = d.department_id AND dep.hospital_id = d.hospital_id
       WHERE (${conditions}) AND d.hospital_id = ?
       ORDER BY d.id`;
    params.push(hospitalId);

    const [rows] = await db.query(sql, params);
    doctors = rows || [];
  }

  // Fallback: no specialty matched from the text, or nobody on staff has that
  // specialty - offer any available doctor instead of a dead end.
  if (doctors.length === 0) {
    const [rows] = await db.query(
      `SELECT d.id, d.first_name, d.last_name, d.specialization, dep.name AS department_name
         FROM doctors d
         LEFT JOIN departments dep ON dep.id = d.department_id AND dep.hospital_id = d.hospital_id
        WHERE d.hospital_id = ?
        ORDER BY d.id LIMIT 3`,
      [hospitalId]
    );
    doctors = rows || [];
    if (doctors.length === 0) {
      return "There are no doctors registered yet, so I can't recommend anyone to consult.";
    }
  }

  const matchedSpecialty = matchedEntry ? matchedEntry.specialty : null;
  const todayDow = new Date().getDay();
  const parts = [];

  for (const doc of doctors.slice(0, 2)) {
    const name = `Dr. ${doc.first_name || ""} ${doc.last_name || ""}`.trim();
    const specLabel = doc.specialization || doc.department_name || "General Medicine";

    // doctor_schedules has no hospital_id column of its own, so it is scoped
    // through the owning doctor row.
    const [todayShifts] = await db.query(
      `SELECT s.start_time, s.end_time
         FROM doctor_schedules s
         JOIN doctors d ON d.id = s.doctor_id
        WHERE s.doctor_id = ? AND s.day_of_week = ? AND d.hospital_id = ?
        ORDER BY s.start_time`,
      [doc.id, todayDow, hospitalId]
    );

    if (todayShifts && todayShifts.length > 0) {
      const hours = todayShifts
        .map((s) => `${formatClockTime(s.start_time)}–${formatClockTime(s.end_time)}`)
        .join(", ");
      parts.push(`${name} (${specLabel}) is available today from ${hours}.`);
    } else {
      const [allShifts] = await db.query(
        `SELECT s.day_of_week, s.start_time, s.end_time
           FROM doctor_schedules s
           JOIN doctors d ON d.id = s.doctor_id
          WHERE s.doctor_id = ? AND d.hospital_id = ?
          ORDER BY s.day_of_week, s.start_time`,
        [doc.id, hospitalId]
      );
      if (!allShifts || allShifts.length === 0) {
        parts.push(`${name} (${specLabel}) has no working hours set up yet.`);
      } else {
        const next = allShifts.find((s) => s.day_of_week > todayDow) || allShifts[0];
        parts.push(
          `${name} (${specLabel}) isn't scheduled today; next available ${SCHEDULE_DAY_NAMES[next.day_of_week]} from ${formatClockTime(next.start_time)}–${formatClockTime(next.end_time)}.`
        );
      }
    }
  }

  const intro = matchedSpecialty
    ? `Based on your symptoms, I'd recommend ${doctors.length > 1 ? "one of these " + matchedSpecialty + " specialists" : "this " + matchedSpecialty + " specialist"}: `
    : "I couldn't pinpoint an exact specialty from your message, so here's a doctor you can start with: ";

  return intro + parts.join(" ");
}

/* ---------------- Role-gated data lookups ----------------
   Each lookup declares:
     roles      - who may run it
     subjects   - the thing the question is ABOUT. At least one must appear
                  or the lookup isn't a candidate at all.
     qualifiers - words that disambiguate lookups sharing a subject
                  ("low stock" vs "expiring" medicines). Scored highest.
     extras     - weaker supporting hints.
     run()      - queries the live tables, ALWAYS scoped to hospitalId.

   run() is never called with a null hospitalId - chat() rejects that first -
   so every statement below can bind hospital_id unconditionally.            */

const LOOKUPS = {
  patients_count: {
    roles: R_ALL,
    subjects: ["patient", "patients"],
    qualifiers: ["registered", "total patients", "patient count"],
    extras: [],
    source: "Patients",
    describe: "Total number of registered patients",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        "SELECT COUNT(*) c FROM patients WHERE hospital_id = ?",
        [hospitalId]
      );
      return `There are ${r.c} registered patients.`;
    },
  },
  doctors_count: {
    roles: R_ALL,
    subjects: ["doctor", "doctors", "physician", "consultant"],
    qualifiers: ["on staff", "doctor count", "total doctors", "how many doctors"],
    extras: ["staff"],
    source: "Doctors",
    describe: "Total number of doctors",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        "SELECT COUNT(*) c FROM doctors WHERE hospital_id = ?",
        [hospitalId]
      );
      return `There are ${r.c} doctors on staff.`;
    },
  },
  appointments_today: {
    roles: R_ALL,
    subjects: ["appointment", "appointments", "booking", "bookings", "consultation"],
    qualifiers: ["today", "scheduled", "booked"],
    extras: ["schedule"],
    source: "Appointments",
    describe: "Appointments scheduled for today",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        `SELECT COUNT(*) c FROM appointments
          WHERE appointment_date = CURDATE() AND status = 'Scheduled' AND hospital_id = ?`,
        [hospitalId]
      );
      return r.c === 0 ? "There are no appointments scheduled for today."
        : `There ${r.c === 1 ? "is 1 appointment" : `are ${r.c} appointments`} scheduled for today.`;
    },
  },
  unpaid_invoices: {
    roles: R_FRONT_DESK,
    subjects: ["invoice", "invoices", "bill", "bills", "billing", "payment", "payments", "dues"],
    qualifiers: ["unpaid", "not paid", "outstanding", "owed", "overdue", "pending", "due", "uncollected"],
    extras: [],
    source: "Billing",
    describe: "Unpaid invoices count and outstanding amount",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        `SELECT COUNT(*) c, COALESCE(SUM(amount),0) s FROM invoices
          WHERE status = 'Unpaid' AND hospital_id = ?`,
        [hospitalId]
      );
      return r.c === 0 ? "There are no unpaid invoices. 🎉"
        : `There ${r.c === 1 ? "is 1 unpaid invoice" : `are ${r.c} unpaid invoices`} totalling ₹${Number(r.s).toFixed(2)}.`;
    },
  },
  revenue_this_month: {
    roles: R_ADMIN,
    // "collect" is a stem - it also covers collected / collection / collections.
    subjects: ["revenue", "income", "earning", "turnover", "collect"],
    qualifiers: ["this month", "earned", "received", "took in"],
    extras: [],
    source: "Billing",
    describe: "Revenue collected this month",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        `SELECT COALESCE(SUM(amount),0) s FROM invoices
          WHERE status='Paid' AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
            AND hospital_id = ?`,
        [hospitalId]
      );
      return `Revenue collected this month: ₹${Number(r.s).toFixed(2)}.`;
    },
  },
  low_stock: {
    roles: R_PHARMACY,
    subjects: ["medicine", "medicines", "drug", "drugs", "stock", "inventory", "pharmacy"],
    qualifiers: ["low", "low stock", "out of stock", "running out", "restock", "reorder", "short", "shortage", "running low"],
    extras: [],
    source: "Pharmacy stock",
    describe: "Medicines low on stock (below 10 units)",
    run: async (question, hospitalId) => {
      const [rows] = await db.query(
        `SELECT name, stock_quantity FROM medicines
          WHERE stock_quantity < 10 AND hospital_id = ?
          ORDER BY stock_quantity`,
        [hospitalId]
      );
      return rows.length === 0 ? "No medicines are low on stock."
        : `${rows.length} medicine${rows.length > 1 ? "s are" : " is"} low on stock: ` +
          rows.map((m) => `${m.name} (${m.stock_quantity} left)`).join(", ") + ".";
    },
  },
  expiring_medicines: {
    roles: R_PHARMACY,
    subjects: ["medicine", "medicines", "drug", "drugs", "stock", "inventory", "pharmacy"],
    qualifiers: ["expire", "expiring", "expiry", "expired", "expiration", "shelf life"],
    extras: [],
    source: "Pharmacy stock",
    describe: "Medicines expiring within 90 days",
    run: async (question, hospitalId) => {
      const [rows] = await db.query(
        `SELECT name, expiry_date FROM medicines
          WHERE expiry_date IS NOT NULL
            AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 90 DAY)
            AND hospital_id = ?
          ORDER BY expiry_date`,
        [hospitalId]
      );
      return rows.length === 0 ? "No medicines expire within the next 90 days."
        : `${rows.length} medicine${rows.length > 1 ? "s" : ""} expiring within 90 days: ` +
          rows.map((m) => `${m.name} (${String(m.expiry_date).slice(0, 10)})`).join(", ") + ".";
    },
  },
  available_beds: {
    roles: R_CLINICAL,
    subjects: ["bed", "beds", "ward", "wards", "occupancy"],
    qualifiers: ["available", "free", "vacant", "empty", "occupied", "open"],
    extras: [],
    source: "Bed management",
    describe: "Bed availability and occupancy",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        `SELECT COUNT(*) t, SUM(status='Available') a, SUM(status='Occupied') o
           FROM beds WHERE hospital_id = ?`,
        [hospitalId]
      );
      if (!r.t) return "No beds are configured yet - set up wards in Bed Management.";
      return `${r.a} of ${r.t} beds are available (${r.o} occupied).`;
    },
  },
  admitted_patients: {
    roles: R_CLINICAL,
    subjects: ["admitted", "admission", "admissions", "inpatient", "inpatients"],
    qualifiers: ["currently admitted", "in hospital", "admitted patients", "who is admitted"],
    extras: [],
    source: "Bed management",
    describe: "Currently admitted patients",
    run: async (question, hospitalId) => {
      const [rows] = await db.query(
        `SELECT CONCAT(p.first_name,' ',p.last_name) n, b.bed_number, w.name w
           FROM admissions a
           JOIN patients p ON p.id = a.patient_id AND p.hospital_id = a.hospital_id
           LEFT JOIN beds b ON b.id = a.bed_id AND b.hospital_id = a.hospital_id
           LEFT JOIN wards w ON w.id = b.ward_id AND w.hospital_id = a.hospital_id
          WHERE a.status='Admitted' AND a.hospital_id = ?
          ORDER BY a.admitted_at DESC`,
        [hospitalId]
      );
      return rows.length === 0 ? "No patients are currently admitted."
        : `${rows.length} patient${rows.length > 1 ? "s are" : " is"} currently admitted: ` +
          rows.map((x) => `${x.n}${x.bed_number ? ` (${x.w} · ${x.bed_number})` : ""}`).join(", ") + ".";
    },
  },
  pending_diagnostics: {
    roles: R_LAB,
    subjects: ["diagnostic", "diagnostics", "test", "tests", "lab", "laboratory", "scan", "report", "reports"],
    qualifiers: ["pending", "awaiting", "not done", "outstanding", "due", "waiting"],
    extras: [],
    source: "Diagnostics",
    describe: "Pending diagnostic tests",
    run: async (question, hospitalId) => {
      const [rows] = await db.query(
        `SELECT t.test_name, CONCAT(p.first_name,' ',p.last_name) n
           FROM diagnostic_tests t
           JOIN patients p ON p.id = t.patient_id AND p.hospital_id = t.hospital_id
          WHERE t.status='Pending' AND t.hospital_id = ?
          ORDER BY t.test_date`,
        [hospitalId]
      );
      return rows.length === 0 ? "There are no pending diagnostic tests."
        : `${rows.length} pending test${rows.length > 1 ? "s" : ""}: ` +
          rows.map((x) => `${x.test_name} for ${x.n}`).join(", ") + ".";
    },
  },
  doctor_for_symptom: {
    roles: R_CLINICAL,
    // Symptom words are the "subject" here - naming a symptom is what makes
    // this a referral question rather than a headcount question.
    subjects: [
      "cough", "lung", "breath", "asthma", "pneumonia", "respiratory", "wheez",
      "heart", "chest pain", "palpitation", "blood pressure", "hypertension", "cardiac",
      "skin", "rash", "acne", "itch", "eczema",
      "bone", "fracture", "joint", "back pain", "knee pain", "sprain",
      "child", "kid", "infant", "baby", "pediatric",
      "eye", "vision", "blurry",
      "tooth", "teeth", "dental", "gum",
      "anxiety", "depression", "mental health", "stress",
      "stomach", "digestion", "nausea", "vomit", "diarrhea", "gastric",
      "kidney", "urine", "urinary",
      "diabetes", "thyroid", "hormone",
      "headache", "migraine", "seizure", "numbness",
      "pregnan", "gynec", "menstru",
      "fever", "cold", "flu", "fatigue",
    ],
    qualifiers: [
      "which doctor", "what doctor", "who should i see", "whom should i see",
      "who do i consult", "whom do i consult", "who can i consult", "whom can i consult",
      "which specialist", "what specialist", "recommend a doctor", "suggest a doctor",
      "consult for", "see for",
    ],
    extras: [],
    source: "Doctors & Schedules",
    describe: "Recommends a doctor by specialty for a described symptom, with today's (or next) working hours",
    run: async (question, hospitalId) => recommendDoctorForSymptom(question, hospitalId),
  },
  active_prescriptions: {
    roles: R_RX,
    subjects: ["prescription", "prescriptions", "rx"],
    qualifiers: ["active", "pending", "undispensed", "to dispense", "waiting", "not dispensed"],
    extras: ["dispense"],
    source: "Prescriptions",
    describe: "Active (undispensed) prescriptions",
    run: async (question, hospitalId) => {
      const [[r]] = await db.query(
        "SELECT COUNT(*) c FROM prescriptions WHERE status='Active' AND hospital_id = ?",
        [hospitalId]
      );
      return r.c === 0 ? "There are no active prescriptions waiting to be dispensed."
        : `There ${r.c === 1 ? "is 1 active prescription" : `are ${r.c} active prescriptions`} waiting to be dispensed.`;
    },
  },
};

/* ---------------- Built-in intent matching (no AI key needed) ---------------- */

// Match on whole words so "bed" doesn't fire on "bedside" and "rx" doesn't
// fire on "rxsomething". Multi-word phrases still match as a phrase.
const kwRegexCache = new Map();
function kwRegex(kw) {
  let re = kwRegexCache.get(kw);
  if (!re) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Anchored at the start of a word only - several keywords are deliberate
    // stems ("pregnan", "wheez", "gynec") that must still match longer words.
    re = new RegExp(`\\b${escaped}`, "i");
    kwRegexCache.set(kw, re);
  }
  return re;
}

// Generic "I want a figure from the records" phrasing. Not tied to any one
// lookup - it only confirms the question is a data request, so wording like
// "how many", "count", "total", "list" all work interchangeably.
const INTENT_RE = new RegExp(
  [
    "\\bhow (many|much)\\b",
    "\\b(count|total|number of|numbers|figure|figures|stats|statistics|summary|status|overview)\\b",
    "\\b(list|show|give|tell|display|fetch|get)\\b",
    "\\b(are|is) there\\b",
    "\\bdo we have\\b",
    "\\bwe have\\b",
    "\\bany\\b",
    "\\bcurrently\\b",
    "\\bright now\\b",
    "\\btoday\\b",
  ].join("|"),
  "i"
);

function countHits(question, words) {
  let n = 0;
  for (const w of words || []) if (kwRegex(w).test(question)) n++;
  return n;
}

/* Scores every lookup regardless of role, so the caller can tell
   "nothing matched" apart from "matched, but your role may not see it".

   A lookup is only a candidate if the question names its SUBJECT - that is
   what keeps "what's the weather" from matching anything. Once a subject is
   present, QUALIFIERS break ties between lookups that share it, and a generic
   data-intent phrase adds a small nudge. This is why "how many patients do we
   have", "total patients", "patient count" and "list patients" all land on
   patients_count without any of them being spelled out anywhere.            */
function scoreLookups(question) {
  const hasIntent = INTENT_RE.test(question);
  const scores = [];
  for (const [key, lu] of Object.entries(LOOKUPS)) {
    const subjectHits = countHits(question, lu.subjects);
    if (subjectHits === 0) continue; // wrong topic entirely - not a candidate
    const score =
      subjectHits * 3 +
      countHits(question, lu.qualifiers) * 5 +
      countHits(question, lu.extras) +
      (hasIntent ? 1 : 0);
    scores.push({ key, score });
  }
  return scores.sort((a, b) => b.score - a.score);
}

// "What does a prescription contain?" shares keywords with the prescriptions
// lookup but is asking for an explanation, not a count. Questions shaped like
// this skip the data lookups and go to general hospital knowledge instead.
const EXPLANATORY_RE = new RegExp(
  [
    "\\b(explain|describe|define|definition of|meaning of|difference between)\\b",
    "\\bwhat (is|are) (a|an)\\b",
    "\\bwhat does (a|an|the)\\b",
    "\\bwhat happens\\b",
    "\\bhow (do|does) .{0,60}\\bwork\\b",
    "\\bwhy (is|are|do|does)\\b",
    // "how do I add a doctor?" - a how-to about using the dashboard.
    "\\b(how|where) (do|can) (i|we|you)\\b",
  ].join("|"),
  "i"
);

// ...but only when it isn't also clearly asking for a figure from the records.
const DATA_REQUEST_RE = /\b(how many|how much|total number|count of|list (all|the)?|show me|right now|currently|today|this month|our|we have)\b/i;

function isExplanatory(question) {
  return EXPLANATORY_RE.test(question) && !DATA_REQUEST_RE.test(question);
}

function matchLookup(question, role) {
  if (isExplanatory(question)) return { key: null, denied: null };
  const ranked = scoreLookups(question);
  const allowed = ranked.find((r) => LOOKUPS[r.key].roles.includes(role));
  return {
    key: allowed ? allowed.key : null,
    // A lookup the question clearly wants but this role may not run.
    denied: !allowed && ranked.length > 0 ? ranked[0].key : null,
  };
}

/* ---------------- Hospital-topic guard (no AI key needed) ---------------- */
// Anything on this list counts as "hospital general information" and gets a
// real answer. Everything else gets the out-of-context reply.
const HOSPITAL_TOPICS = [
  "hospital", "clinic", "ward", "opd", "ipd", "icu", "emergency", "casualty", "triage",
  "patient", "patients", "doctor", "doctors", "nurse", "nursing", "staff", "physician",
  "surgeon", "specialist", "specialization", "department", "departments",
  "appointment", "appointments", "booking", "slot", "schedule", "consultation", "visit",
  "admission", "admissions", "admit", "admitted", "discharge", "inpatient", "outpatient",
  "bed", "beds", "occupancy", "operation", "surgery", "theatre", "ot",
  "medicine", "medicines", "drug", "drugs", "pharmacy", "pharmacist", "stock", "inventory",
  "expiry", "expire", "expiring", "dosage", "dose", "prescription", "prescriptions", "rx", "dispense",
  "diagnosis", "diagnostic", "diagnostics", "lab", "laboratory", "test", "tests", "report", "reports",
  "radiology", "scan", "xray", "x-ray", "mri", "ct", "ultrasound", "pathology", "sample", "specimen",
  "bill", "bills", "billing", "invoice", "invoices", "payment", "payments", "paid", "unpaid",
  "due", "outstanding", "revenue", "refund", "insurance", "claim", "tpa", "receipt", "charges",
  "medical", "health", "healthcare", "treatment", "therapy", "symptom", "symptoms", "disease",
  "illness", "injury", "vaccine", "vaccination", "immunisation", "immunization", "blood", "donor",
  "ambulance", "referral", "case sheet", "medical record", "ehr", "emr", "vitals",
  "role", "roles", "user", "users", "permission", "login", "dashboard", "module", "medicare",
];
const HOSPITAL_TOPIC_RE = new RegExp(`\\b(${HOSPITAL_TOPICS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i");

function looksHospitalRelated(question) {
  return HOSPITAL_TOPIC_RE.test(question);
}

/* ---------------- Groq helpers (used only when a key exists) ---------------- */

async function groqChat(messages, maxTokens = 300, retriesLeft = 1) {
  const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.2,
      // gpt-oss style models spend the token budget on hidden reasoning and
      // return an empty `content` if it runs out. Keep reasoning minimal.
      reasoning_effort: "low",
    }),
  });
  if (resp.status === 429) {
    // Groq's free tier throttles easily - one short retry usually clears it.
    if (retriesLeft > 0) {
      const wait = Number(resp.headers.get("retry-after")) * 1000;
      await new Promise((r) => setTimeout(r, Math.min(Number.isFinite(wait) && wait > 0 ? wait : 1500, 4000)));
      return groqChat(messages, maxTokens, retriesLeft - 1);
    }
    const e = new Error("Rate limit reached on the AI service. Try again in a moment.");
    e.status = 429;
    throw e;
  }
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    const e = new Error(`AI service error (${resp.status}) ${detail.slice(0, 200)}`);
    e.status = 502;
    throw e;
  }
  const data = await resp.json();
  return (data.choices?.[0]?.message?.content || "").trim();
}

async function groqPickLookup(question, role) {
  const allowed = Object.entries(LOOKUPS).filter(([, l]) => l.roles.includes(role));
  if (!allowed.length) return null;
  const catalog = allowed.map(([k, l]) => `${k}: ${l.describe}`).join("\n");
  const out = await groqChat([
    { role: "system", content:
      "You route hospital-dashboard questions to ONE lookup key from the catalog. " +
      "Reply with ONLY the key, or NONE if nothing fits.\nCatalog:\n" + catalog },
    { role: "user", content: question },
  ], 200);
  const key = (out.split(/\s/)[0] || "").toLowerCase().replace(/[^a-z_]/g, "");
  return LOOKUPS[key] && LOOKUPS[key].roles.includes(role) ? key : null;
}

// Answers hospital / healthcare questions, and returns the OUT_OF_SCOPE
// sentinel for anything else instead of drifting off topic.
const OUT_OF_SCOPE_TOKEN = "OUT_OF_SCOPE";

// The real navigation, so how-to answers don't invent screen names.
const DASHBOARD_MODULES =
  "Dashboard, Patients, Doctors, Departments, Appointments, Bed Management, " +
  "Diagnostics, Pharmacy, Prescriptions, Billing, POS, Reports, Users, Settings";

// The widget renders plain text, so strip markdown the model adds anyway.
function stripMarkdown(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)\*(\S.*?\S|\S)\*(?=\s|$)/g, "$1$2")
    .replace(/`{1,3}([^`]+)`{1,3}/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "- ")
    .trim();
}

async function groqGeneralAnswer(question) {
  const raw = await groqChat([
    {
      role: "system",
      content:
        "You are MediCare's hospital dashboard assistant.\n\n" +
        `The dashboard's modules are: ${DASHBOARD_MODULES}. Never name a module that is not on that list.\n\n` +
        "SCOPE: hospitals and healthcare only - patients, doctors, departments, appointments, " +
        "admissions, beds and wards, OPD/IPD/ICU, surgery, nursing, pharmacy and medicines, " +
        "prescriptions, diagnostics and lab tests, diagnoses, symptoms and general medical information, " +
        "billing, invoices, payments, insurance, medical records, hospital administration and staff roles, " +
        "and how to use the MediCare dashboard itself.\n\n" +
        "RULES:\n" +
        `1. If the question is NOT within that scope, reply with exactly ${OUT_OF_SCOPE_TOKEN} and nothing else. ` +
        "Do not explain, do not apologise, do not answer it partially.\n" +
        "2. If it IS within scope, answer it directly and helpfully in 2-5 short sentences.\n" +
        "3. You cannot read this hospital's live records here. Never invent counts, names, dates, " +
        "amounts or patient records. If the user wants live figures, say the dashboard modules hold them.\n" +
        "4. Give general medical information only - never a personal diagnosis or a treatment plan; " +
        "point the user to a doctor for that.\n" +
        "5. Plain text, no markdown headings or bullet characters.",
    },
    { role: "user", content: question },
  ], 700);

  const answer = raw.trim();
  if (!answer) return { outOfScope: false, answer: "" };
  // The model sometimes wraps the sentinel in quotes or punctuation.
  if (answer.toUpperCase().includes(OUT_OF_SCOPE_TOKEN)) return { outOfScope: true, answer: "" };
  return { outOfScope: false, answer: stripMarkdown(answer) };
}

/* ---------------- Audit log ---------------- */

async function logChat(userId, scope, question, answer, source) {
  try {
    await db.query(
      "INSERT INTO ai_chat_logs (user_id, scope, question, answer, source) VALUES (?, ?, ?, ?, ?)",
      [userId, scope, question.slice(0, 500), (answer || "").slice(0, 1000), source || null]);
  } catch (e) { /* logging must never break the answer */ }
}

/* ---------------- PRIVATE: /api/assistant/chat ---------------- */

exports.chat = async (req, res) => {
  try {
    const question = (req.body.question || "").trim();
    if (!question) return res.status(400).json({ message: "question is required" });

    const role = req.user?.role || "Guest";
    const hospitalId = getHospitalId(req);

    // Multi-tenant hard stop: every lookup binds hospital_id, so without one
    // there is no safe query to run. A Super Admin lands here only before
    // picking a hospital in the switcher - answering across all hospitals
    // would leak one tenant's numbers into another's.
    if (hospitalId === null && !isExplanatory(question) && scoreLookups(question).length > 0) {
      const answer =
        role === "Super Admin"
          ? "Please pick a hospital from the switcher at the top first - I report figures for one hospital at a time."
          : "Your account isn't assigned to a hospital yet, so I can't look up any records. Please ask an Admin.";
      await logChat(req.user?.id || null, "private", question, answer, "Tenant scope");
      return res.json({ answer, source: "Tenant scope", mode: GROQ_KEY ? "smart" : "built-in" });
    }

    const matched = matchLookup(question, role);
    let lookupKey = matched.key;

    if (!lookupKey && !matched.denied && !isExplanatory(question) && GROQ_KEY) {
      try {
        lookupKey = await groqPickLookup(question, role);
      } catch (err) {
        console.error("assistant groq routing error:", err.message);
        lookupKey = null;
      }
    }

    let answer = "";
    let source = null;

    // -------------------------
    // ROLE NOT PERMITTED
    // -------------------------
    // The question clearly wants a lookup, but this role may not run it.
    // Say so instead of silently answering something else.
    if (!lookupKey && matched.denied) {
      answer = `Your ${role} account doesn't have access to ${LOOKUPS[matched.denied].describe.toLowerCase()}. Please ask an Admin.`;
      source = "Access control";
      await logChat(req.user?.id || null, "private", question, answer, source);
      return res.json({ answer, source, mode: GROQ_KEY ? "smart" : "built-in" });
    }

    // -------------------------
    // LIVE DATABASE LOOKUP
    // -------------------------
    if (lookupKey && hospitalId === null) {
      // Belt and braces: the AI router can also land on a lookup. No lookup
      // may run without a tenant to scope it to.
      lookupKey = null;
    }

    if (lookupKey) {
      const lookup = LOOKUPS[lookupKey];

      try {
        const facts = await lookup.run(question, hospitalId);
        answer = facts;
        source = lookup.source;

        // Beautify database answer with Groq
        if (GROQ_KEY) {
          try {
            const phrased = await groqChat([
              {
                role: "system",
                content:
                  "You are MediCare's dashboard assistant. Rephrase the verified facts as one short, friendly sentence. " +
                  "You MUST keep every exact number, name and date from the facts - never replace numbers with words " +
                  "like 'most', 'a few' or 'several'. Do not add anything that is not in the facts.",
              },
              { role: "user", content: `Question: ${question}\nVerified facts: ${facts}` },
            ], 500);

            // Every figure in the verified facts must survive verbatim.
            // Compare as whole numbers, not substrings - otherwise a dropped
            // count of "2" looks "kept" because the text says "250mg".
            const factNumbers = facts.match(/\d+(?:\.\d+)?/g) || [];
            const phrasedNumbers = (phrased || "").match(/\d+(?:\.\d+)?/g) || [];
            const pool = [...phrasedNumbers];
            const keptAll = factNumbers.every((n) => {
              const at = pool.indexOf(n);
              if (at === -1) return false;
              pool.splice(at, 1); // consume it, so one "5" can't cover two
              return true;
            });
            answer = phrased && keptAll ? phrased : facts;
          } catch {
            answer = facts;
          }
        }
      } catch (lookupErr) {
        console.error(`assistant lookup [${lookupKey}] failed:`, lookupErr.message);
        answer = "I couldn't retrieve the requested hospital data right now.";
        source = "Database";
      }
    }

    // -------------------------
    // GENERAL HOSPITAL KNOWLEDGE  /  OUT OF CONTEXT
    // -------------------------
    else {
      let handled = false;

      if (GROQ_KEY) {
        try {
          const result = await groqGeneralAnswer(question);
          if (result.outOfScope) {
            answer = OUT_OF_SCOPE;
            source = null;
            handled = true;
          } else if (result.answer) {
            answer = result.answer;
            source = "General Knowledge";
            handled = true;
          }
        } catch (err) {
          // An AI outage is NOT the same as an off-topic question - never
          // report it as "out of my Context". Fall through to the keyword
          // guard below so the user still gets a sensible reply.
          console.error("assistant groq general knowledge error:", err.message);
        }
      }

      // Built-in guard: used when there is no AI key, or the AI call failed.
      if (!handled) {
        if (looksHospitalRelated(question)) {
          answer =
            "I can answer that from your live records - try asking about patient or doctor counts, " +
            "today's appointments, bed availability, admitted patients, unpaid invoices, revenue this month, " +
            "low or expiring pharmacy stock, pending lab tests, active prescriptions, or which doctor to consult " +
            "for a symptom.";
          source = "Assistant help";
        } else {
          answer = OUT_OF_SCOPE;
          source = null;
        }
      }
    }

    await logChat(req.user?.id || null, "private", question, answer, source);
    res.json({ answer, source, mode: GROQ_KEY ? "smart" : "built-in" });
  } catch (err) {
    console.error("assistant chat:", err.message);
    res.status(500).json({ message: "Assistant failed to answer", error: err.message });
  }
};

/* ---------------- PUBLIC: /api/assistant/public ---------------- */
// Landing-page bot. Answers ONLY from this product knowledge base - it has
// no access to hospital records because the visitor is not signed in.

const PRODUCT_KB = [
  { keywords: ["what is", "about", "medicare", "overview"], source: "About",
    answer: "MediCare is a full hospital management system: patients, doctors, appointments with slot booking, diagnostics, pharmacy, prescriptions, bed management, billing with Razorpay, reports, and role-based staff accounts - all on one dashboard." },
  { keywords: ["module", "modules", "feature", "features", "what can"], source: "Modules",
    answer: "There are 13+ modules: Dashboard, Patients (with full history), Doctors & Departments, Appointments with a calendar and free-slot booking, Diagnostics, Pharmacy, Prescriptions linked to stock, Bed Management with an occupancy grid, Billing with online payments, PDF receipts, Reports, Users & roles, and global search." },
  { keywords: ["login", "sign in", "signin", "password", "demo", "credentials"], source: "Getting started",
    answer: "Click Sign in (top right). The demo account is admin@medicare.com with password medicare123. Different roles - doctor, receptionist, pharmacist, lab technician - see different modules after login." },
  { keywords: ["payment", "razorpay", "billing", "pay", "upi"], source: "Payments",
    answer: "Billing supports Razorpay checkout (UPI and cards). Without API keys it runs in a demo mode that simulates payments end to end, so you can try the full flow before connecting a Razorpay account." },
  { keywords: ["role", "roles", "access", "permission", "staff"], source: "Roles",
    answer: "Five staff roles are built in: Admin, Doctor, Receptionist, Pharmacist and Lab Technician. Each role sees only its own modules, and the backend enforces the same rules on every API request." },
  { keywords: ["tech", "stack", "technology", "built", "react", "mysql"], source: "Technology",
    answer: "MediCare runs on React 18 + Vite + Tailwind on the frontend, Node.js + Express on the backend, MySQL for data, JWT sessions with bcrypt passwords, Recharts for graphs and Razorpay for payments." },
  { keywords: ["bed", "beds", "ward", "admission"], source: "Bed management",
    answer: "Bed Management gives you a live occupancy grid per ward (available, occupied, cleaning, blocked), one-click admissions into free beds, and a discharge flow that returns beds through a cleaning cycle." },
  { keywords: ["appointment", "slot", "booking", "calendar"], source: "Appointments",
    answer: "Appointments support per-doctor working hours: the booking form only offers that doctor's free slots for the chosen day, and double-booking is blocked on the server. There's also a month-view calendar." },
];

exports.publicChat = async (req, res) => {
  try {
    const question = (req.body.question || "").trim();
    if (!question) return res.status(400).json({ message: "question is required" });
    const q = question.toLowerCase();

    let best = null, bestScore = 0;
    for (const entry of PRODUCT_KB) {
      let score = 0;
      for (const kw of entry.keywords) if (q.includes(kw)) score += kw.includes(" ") ? 2 : 1;
      if (score > bestScore) { bestScore = score; best = entry; }
    }

    let answer, source;
    if (best) { answer = best.answer; source = best.source; }
    else {
      answer = "I can tell you about MediCare's modules, roles, payments, appointments, bed management, the tech stack, or how to sign in. For live hospital data, please sign in first - I can only share product information out here.";
      source = null;
    }

    if (GROQ_KEY && best) {
      try {
        answer = await groqChat([
          { role: "system", content:
            "You are the MediCare product assistant on a public landing page. Rephrase the provided product facts " +
            "as a short friendly answer. Never invent features, prices or data. Never claim access to hospital records." },
          { role: "user", content: `Visitor question: ${question}\nProduct facts: ${best.answer}` },
        ], 500) || best.answer;
      } catch { /* keep template answer */ }
    }

    await logChat(null, "public", question, answer, source);
    res.json({ answer, source, mode: GROQ_KEY ? "smart" : "built-in" });
  } catch (err) {
    console.error("assistant public:", err.message);
    res.status(500).json({ message: "Assistant failed to answer", error: err.message });
  }
};