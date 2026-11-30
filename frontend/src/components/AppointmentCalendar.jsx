import { useMemo, useState } from "react";

const STATUS_DOT = {
  Scheduled: "bg-teal-500",
  Completed: "bg-green-500",
  Cancelled: "bg-red-400",
  "No Show": "bg-gray-400",
};

export default function AppointmentCalendar({ appointments, onSelect }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-11
  const [selectedDay, setSelectedDay] = useState(null);

  // Group appointments by "YYYY-MM-DD"
  const byDay = useMemo(() => {
    const map = {};
    appointments.forEach((a) => {
      const key = String(a.appointment_date).slice(0, 10);
      (map[key] = map[key] || []).push(a);
    });
    return map;
  }, [appointments]);

  const first = new Date(year, month, 1);
  const startWeekday = first.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = first.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const keyFor = (d) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const isToday = (d) =>
    d === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const prevMonth = () => {
    setSelectedDay(null);
    if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1);
  };
  const nextMonth = () => {
    setSelectedDay(null);
    if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1);
  };

  const dayAppts = selectedDay ? (byDay[keyFor(selectedDay)] || []) : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Month grid */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-teal-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold">{monthLabel}</h3>
          <div className="flex gap-2">
            <button onClick={prevMonth} className="w-8 h-8 rounded-lg border border-teal-100 hover:bg-teal-50">‹</button>
            <button onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); setSelectedDay(today.getDate()); }}
              className="px-3 h-8 rounded-lg border border-teal-100 hover:bg-teal-50 text-sm">Today</button>
            <button onClick={nextMonth} className="w-8 h-8 rounded-lg border border-teal-100 hover:bg-teal-50">›</button>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-[11px] uppercase tracking-wide text-ink/40 mb-1">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <div key={`x${i}`} />;
            const appts = byDay[keyFor(d)] || [];
            const selected = selectedDay === d;
            return (
              <button
                key={d}
                onClick={() => { setSelectedDay(d); onSelect && onSelect(keyFor(d)); }}
                className={`min-h-[72px] rounded-lg border p-1.5 text-left transition-colors align-top ${
                  selected ? "border-teal-500 bg-teal-50"
                  : isToday(d) ? "border-teal-300 bg-teal-50/50"
                  : "border-teal-50 hover:border-teal-200 hover:bg-teal-50/40"
                }`}
              >
                <div className={`text-xs font-semibold ${isToday(d) ? "text-teal-700" : "text-ink/70"}`}>{d}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {appts.slice(0, 4).map((a) => (
                    <span key={a.id} title={`${String(a.appointment_time).slice(0,5)} ${a.patient_name}`}
                      className={`w-2 h-2 rounded-full ${STATUS_DOT[a.status] || "bg-gray-300"}`} />
                  ))}
                  {appts.length > 4 && <span className="text-[10px] text-ink/50">+{appts.length - 4}</span>}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex gap-4 mt-4 text-xs text-ink/60">
          {Object.entries(STATUS_DOT).map(([label, cls]) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${cls}`} /> {label}
            </span>
          ))}
        </div>
      </div>

      {/* Day panel */}
      <div className="bg-white rounded-xl border border-teal-100 p-5">
        <h3 className="font-display font-bold mb-3">
          {selectedDay ? new Date(year, month, selectedDay).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) : "Pick a day"}
        </h3>
        {!selectedDay && <p className="text-sm text-ink/50">Click a date to see its appointments.</p>}
        {selectedDay && dayAppts.length === 0 && <p className="text-sm text-ink/50">No appointments on this day.</p>}
        <ul className="space-y-2">
          {dayAppts
            .slice()
            .sort((a, b) => String(a.appointment_time).localeCompare(String(b.appointment_time)))
            .map((a) => (
            <li key={a.id} className="border border-teal-50 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{String(a.appointment_time).slice(0, 5)} — {a.patient_name}</span>
                <span className={`w-2.5 h-2.5 rounded-full ${STATUS_DOT[a.status] || "bg-gray-300"}`} title={a.status} />
              </div>
              <div className="text-xs text-ink/60 mt-0.5">Dr. {a.doctor_name} · {a.department_name || "—"}</div>
              {a.notes && <div className="text-xs text-ink/50 mt-0.5">{a.notes}</div>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
