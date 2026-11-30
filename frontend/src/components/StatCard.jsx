export default function StatCard({ label, value, icon, hint }) {
  return (
    <div className="bg-white rounded-xl border border-teal-100 p-5 flex items-start gap-4">
      <div className="w-11 h-11 rounded-lg bg-teal-50 text-teal-600 grid place-items-center text-xl">
        {icon}
      </div>
      <div>
        <div className="text-2xl font-display font-bold leading-tight">{value}</div>
        <div className="text-sm text-ink/60">{label}</div>
        {hint && <div className="text-xs text-teal-600 mt-0.5">{hint}</div>}
      </div>
    </div>
  );
}
