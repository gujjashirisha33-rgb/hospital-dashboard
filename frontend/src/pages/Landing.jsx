import { useState } from "react";
import { Link } from "react-router-dom";
import AssistantWidget from "../components/AssistantWidget.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

/* ---------------- content (all original copy about YOUR product) ---------------- */

const STATS = [
  { value: "12+", label: "Integrated modules" },
  { value: "5", label: "Staff roles with RBAC" },
  { value: "40+", label: "REST API endpoints" },
  { value: "UPI · Cards", label: "Payments via Razorpay" },
];

const MODULES = [
  { icon: "☺", title: "Patients & History", text: "Full patient registry with a one-click timeline of every visit, test, prescription and bill." },
  { icon: "✚", title: "Doctors & Departments", text: "Manage specialists and departments, with doctor counts and search across the whole staff." },
  { icon: "◷", title: "Appointments + Calendar", text: "Book, filter and reschedule in a table or a month-view calendar with per-day drill-downs." },
  { icon: "⚕", title: "Diagnostics", text: "Order lab and imaging tests, track Pending → In Progress → Completed, and record results." },
  { icon: "✛", title: "Pharmacy", text: "Medicine inventory with low-stock alerts, expiry warnings and one-click dispense or restock." },
  { icon: "℞", title: "Prescriptions", text: "Prescriptions linked to your pharmacy - dispensing automatically reduces stock in one transaction." },
  { icon: "₹", title: "Billing & Razorpay", text: "Invoices with live online checkout, a demo mode for testing, and locked records once paid." },
  { icon: "▦", title: "Live Operations", text: "Appointment trends, gender and status splits, and department workload the moment you sign in." },
  { icon: "🧾", title: "PDF Receipts", text: "Branded payment receipts generated on demand using your own hospital profile and details." },
  { icon: "▥", title: "Reports & Analytics", text: "Revenue by month, outstanding dues, stock value and status breakdowns across every module." },
  { icon: "◉", title: "Users & Roles", text: "Staff accounts with bcrypt passwords and role-based menus for admins, doctors, pharmacists and more." },
  { icon: "🔍", title: "Global Search", text: "One search box that finds patients, doctors and medicines from anywhere in the app." },
];

const STEPS = [
  { n: 1, title: "Register", text: "Add the patient once - their record follows them everywhere." },
  { n: 2, title: "Book", text: "Schedule with the right doctor in the table or calendar view." },
  { n: 3, title: "Consult & test", text: "Order diagnostics and record results against the visit." },
  { n: 4, title: "Prescribe", text: "Prescribe from live pharmacy stock and dispense in one click." },
  { n: 5, title: "Bill & collect", text: "Raise the invoice and collect online through Razorpay." },
  { n: 6, title: "Track", text: "Watch revenue, stock and workload update in Reports." },
];

const SECURITY = [
  { title: "Sign-in required everywhere", text: "Every API route is protected with 12-hour JWT sessions - nothing is readable without logging in." },
  { title: "Passwords done right", text: "Credentials are bcrypt-hashed and never stored or sent in plain text." },
  { title: "Role-based access", text: "Menus and APIs are both filtered by role, so a pharmacist physically cannot open billing." },
  { title: "Financial records locked", text: "Paid invoices can't be edited or deleted, and payment signatures are verified server-side." },
];

const FAQS = [
  { q: "What technology does MediCare run on?", a: "React 18 with Vite and Tailwind on the frontend, Node.js with Express on the backend, and MySQL for data. Charts are drawn with Recharts and payments run through Razorpay." },
  { q: "Do I need Razorpay keys to try payments?", a: "No. Without keys, Billing runs in a demo mode that simulates successful payments end to end. Add your Razorpay test keys later and the same button opens real checkout." },
  { q: "How do staff roles work?", a: "Five roles are built in - Admin, Doctor, Receptionist, Pharmacist and Lab Technician. Each sees only its own modules, and the backend enforces the same rules independently of the UI." },
  { q: "Can I run it on my own machine?", a: "Yes - it's designed for local or self-hosted use. Load the SQL schema, set your database password in one .env file, and start the backend and frontend with npm." },
  { q: "Can the modules be customized?", a: "Every module follows the same simple routes → controller → page pattern, so renaming fields, adding columns or building new modules is straightforward." },
];

/* ---------------- page ---------------- */

export default function Landing() {
  return (
    <div className="bg-white text-ink">
      <Navbar />
      <Hero />
      <StatsBand />
      <Modules />
      <HowItWorks />
      <Security />
      <Faq />
      <CtaBand />
      <Footer />
      <AssistantWidget mode="public" />
    </div>
  );
}

function Navbar() {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-teal-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-teal-500 grid place-items-center font-display font-bold text-white text-lg">+</div>
          <div>
            <div className="font-display font-bold leading-tight">MediCare</div>
            <div className="text-[10px] text-ink/50 tracking-wide uppercase">Hospital Management</div>
          </div>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm text-ink/70">
          <a href="#features" className="hover:text-teal-600">Features</a>
          <a href="#how" className="hover:text-teal-600">How it works</a>
          <a href="#security" className="hover:text-teal-600">Security</a>
          <a href="#faq" className="hover:text-teal-600">FAQ</a>
        </nav>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            title={theme === "green" ? "Switch to white background" : "Switch to green background"}
            aria-label="Toggle background color"
            className="w-9 h-9 rounded-full border border-teal-100 grid place-items-center hover:bg-teal-50 transition-colors text-base"
          >
            {theme === "green" ? "☀️" : "🌿"}
          </button>
          <Link to="/login" className="px-4 py-2 rounded-lg bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600">
            Sign in
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section className={`relative overflow-hidden text-white ${isGreen ? "bg-teal-700" : "bg-ink"}`}>
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl" />
      <div className="relative max-w-6xl mx-auto px-4 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-block text-xs font-semibold tracking-wide uppercase bg-teal-500/15 text-teal-100 border border-teal-500/30 rounded-full px-3 py-1 mb-5">
            Hospital Management System
          </span>
          <h1 className="font-display font-bold text-4xl lg:text-5xl leading-tight">
            Run your entire hospital on one connected dashboard
          </h1>
          <p className="mt-5 text-teal-50/70 text-lg leading-relaxed">
            Patients, appointments, diagnostics, pharmacy, prescriptions and billing -
            every department working from the same real-time data, with online payments built in.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="px-6 py-3 rounded-xl bg-teal-500 font-semibold hover:bg-teal-600 transition-colors">
              Sign in to dashboard →
            </Link>
            <a href="#features" className="px-6 py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/5 transition-colors">
              Explore features
            </a>
            {/* TODO: replace +91XXXXXXXXXX with your real reception/front-desk number, e.g. tel:+919876543210 */}
            <a
              href="tel:+918688202747"
              className="px-6 py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/5 transition-colors inline-flex items-center gap-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              Call to book an appointment
            </a>
          </div>
        </div>

        {/* Illustrative panel - pure CSS, no screenshots */}
        <div className="hidden lg:block">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur">
            <div className="flex gap-1.5 mb-4">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MiniStat label="Appointments today" value="18" />
              <MiniStat label="Beds available" value="21" />
              <MiniStat label="Low-stock medicines" value="2" accent="text-amber-300" />
              <MiniStat label="Outstanding (₹)" value="8,000" accent="text-red-300" />
            </div>
            <div className="mt-3 bg-white/5 rounded-xl p-4 border border-white/10">
              <div className="text-xs text-teal-50/50 mb-2">Appointments - last 7 days</div>
              <div className="flex items-end gap-1.5 h-20">
                {[35, 55, 40, 70, 50, 85, 60].map((h, i) => (
                  <div key={i} className="flex-1 rounded-t bg-teal-400/80" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniStat({ label, value, accent = "text-white" }) {
  return (
    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
      <div className={`font-display font-bold text-2xl ${accent}`}>{value}</div>
      <div className="text-xs text-teal-50/50 mt-0.5">{label}</div>
    </div>
  );
}

function StatsBand() {
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section className={`border-b ${isGreen ? "border-white/10 bg-teal-700 text-white" : "border-teal-100 bg-surface"}`}>
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {STATS.map((s) => (
          <div key={s.label}>
            <div className={`font-display font-bold text-2xl ${isGreen ? "text-teal-200" : "text-teal-600"}`}>{s.value}</div>
            <div className={`text-sm mt-1 ${isGreen ? "text-teal-50/70" : "text-ink/60"}`}>{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionHead({ kicker, title, sub, dark = false }) {
  return (
    <div className="text-center max-w-2xl mx-auto mb-12">
      {kicker && <div className={`text-xs font-semibold tracking-wide uppercase mb-2 ${dark ? "text-teal-200" : "text-teal-600"}`}>{kicker}</div>}
      <h2 className={`font-display font-bold text-3xl ${dark ? "text-white" : ""}`}>{title}</h2>
      {sub && <p className={`mt-3 ${dark ? "text-teal-50/70" : "text-ink/60"}`}>{sub}</p>}
    </div>
  );
}

function Modules() {
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section id="features" className={`py-20 ${isGreen ? "bg-teal-700 text-white" : ""}`}>
      <div className="max-w-6xl mx-auto px-4">
        <SectionHead
          title="Everything a hospital front office needs"
          sub="Twelve modules that share one database - so a prescription knows the stock, and a payment knows the patient."
          dark={isGreen}
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {MODULES.map((m) => (
            <div
              key={m.title}
              className={`rounded-2xl p-6 transition-all hover:-translate-y-0.5 ${
                isGreen
                  ? "bg-white/10 border border-white/15 hover:bg-white/15"
                  : "bg-white border border-teal-100 hover:shadow-lg"
              }`}
            >
              <div className={`w-11 h-11 rounded-xl grid place-items-center text-xl mb-4 ${isGreen ? "bg-white/15 text-white" : "bg-teal-50 text-teal-600"}`}>{m.icon}</div>
              <h3 className={`font-display font-bold mb-1.5 ${isGreen ? "text-white" : ""}`}>{m.title}</h3>
              <p className={`text-sm leading-relaxed ${isGreen ? "text-teal-50/70" : "text-ink/60"}`}>{m.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section id="how" className={`py-20 text-white ${isGreen ? "bg-teal-700" : "bg-ink"}`}>
      <div className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display font-bold text-3xl">One patient journey, zero re-typing</h2>
          <p className={`mt-3 ${isGreen ? "text-teal-50/70" : "text-teal-50/60"}`}>Each step hands its data to the next - from the front desk to the finance report.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className={`rounded-2xl p-6 transition-all ${
                isGreen ? "bg-white/10 border border-white/15 hover:bg-white/15 hover:-translate-y-0.5" : "bg-white/5 border border-white/10"
              }`}
            >
              <div className={`w-9 h-9 rounded-full grid place-items-center font-display font-bold mb-4 ${isGreen ? "bg-white/15" : "bg-teal-500"}`}>{s.n}</div>
              <h3 className="font-display font-bold mb-1.5">{s.title}</h3>
              <p className={`text-sm leading-relaxed ${isGreen ? "text-teal-50/70" : "text-teal-50/60"}`}>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Security() {
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section id="security" className={`py-20 ${isGreen ? "bg-teal-700 text-white" : ""}`}>
      <div className="max-w-6xl mx-auto px-4">
        <SectionHead
          title="Locked down by default"
          sub="Access control isn't a setting you switch on later - it's how the system is built."
          dark={isGreen}
        />
        <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
          {SECURITY.map((s) => (
            <div
              key={s.title}
              className={`flex gap-4 rounded-2xl p-6 ${isGreen ? "bg-white/10 border border-white/15" : "bg-surface border border-teal-100"}`}
            >
              <div className={`w-10 h-10 shrink-0 rounded-xl grid place-items-center ${isGreen ? "bg-white/15 text-white" : "bg-teal-500 text-white"}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <div>
                <h3 className={`font-display font-bold mb-1 ${isGreen ? "text-white" : ""}`}>{s.title}</h3>
                <p className={`text-sm leading-relaxed ${isGreen ? "text-teal-50/70" : "text-ink/60"}`}>{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  const { theme } = useTheme();
  const isGreen = theme === "green";
  return (
    <section id="faq" className={`py-20 ${isGreen ? "bg-teal-700 text-white" : "bg-surface"}`}>
      <div className="max-w-3xl mx-auto px-4">
        <SectionHead title="Common questions" dark={isGreen} />
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <div
              key={f.q}
              className={`rounded-xl overflow-hidden ${isGreen ? "bg-white/10 border border-white/15" : "bg-white border border-teal-100"}`}
            >
              <button
                onClick={() => setOpen(open === i ? -1 : i)}
                className={`w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-medium ${
                  isGreen ? "text-white hover:bg-white/10" : "hover:bg-teal-50/40"
                }`}
              >
                {f.q}
                <span className={`transition-transform ${open === i ? "rotate-45" : ""} ${isGreen ? "text-teal-200" : "text-teal-600"}`}>+</span>
              </button>
              {open === i && <div className={`px-5 pb-4 text-sm leading-relaxed ${isGreen ? "text-teal-50/70" : "text-ink/60"}`}>{f.a}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="py-16">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-gradient-to-r from-teal-600 to-teal-500 rounded-3xl p-10 text-center text-white">
          <h2 className="font-display font-bold text-3xl">See your hospital in one place</h2>
          <p className="text-teal-50/80 mt-3">Sign in and explore every module with the included sample data.</p>
          <Link to="/login" className="inline-block mt-6 px-8 py-3 rounded-xl bg-white text-teal-700 font-semibold hover:bg-teal-50 transition-colors">
            Open the dashboard →
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-ink text-teal-50/60">
      <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500 grid place-items-center font-display font-bold text-white">+</div>
            <span className="font-display font-bold text-white">MediCare</span>
          </div>
          <p className="leading-relaxed">
            A full-stack hospital management system - React, Express and MySQL,
            with Razorpay payments and role-based access built in.
          </p>
        </div>
        <div>
          <div className="font-semibold text-white mb-3">Features</div>
          <ul className="space-y-1.5">
            <li>Patients · Doctors · Appointments</li>
            <li>Diagnostics · Pharmacy · Prescriptions</li>
            <li>Billing · Reports · Users</li>
          </ul>
        </div>
        <div>
          <div className="font-semibold text-white mb-3">Get started</div>
          <ul className="space-y-1.5">
            <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
            <li><a href="#modules" className="hover:text-white">Explore modules</a></li>
            <li><a href="#faq" className="hover:text-white">FAQ</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}