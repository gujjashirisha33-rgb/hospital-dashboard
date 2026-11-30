import { NavLink } from "react-router-dom";
import { getCurrentUser, getHospitalBrand } from "../api/auth.js";
import { canAccess } from "../utils/rbac.js";

const LINKS = [
  { section: "Overview", items: [{ to: "/dashboard", label: "Dashboard", icon: "▦", live: true }] },
  {
    section: "Care",
    items: [
      { to: "/patients", label: "Patients", icon: "☺", live: true },
      { to: "/doctors", label: "Doctors", icon: "✚", live: true },
      { to: "/departments", label: "Departments", icon: "▤", live: true },
      { to: "/appointments", label: "Appointments", icon: "◷", live: true },
      { to: "/diagnostics", label: "Diagnostics", icon: "⚕", live: true },
      { to: "/beds", label: "Bed Management", icon: "▦", live: true },
    ],
  },
  {
    section: "Operations",
    items: [
      { to: "/pharmacy", label: "Pharmacy", icon: "✛", live: true },
      { to: "/pos", label: "Point of Sale", icon: "🛒", live: true },
      { to: "/billing", label: "Billing", icon: "₹", live: true },
      { to: "/prescriptions", label: "Prescriptions", icon: "℞", live: true },
      { to: "/reports", label: "Reports", icon: "▥", live: true },
    ],
  },
  {
    section: "System",
    items: [
      { to: "/users", label: "Users", icon: "◉", live: true },
      { to: "/settings", label: "Settings", icon: "⚙", live: true },
    ],
  },
];

export default function Sidebar() {
  const user = getCurrentUser();
  const hospital = getHospitalBrand();
  const groups = LINKS.map((g) => ({
    ...g,
    items: g.items.filter((item) => user && canAccess(user.role, item.to)),
  })).filter((g) => g.items.length > 0);

  return (
    <aside className="w-60 shrink-0 bg-ink text-teal-50 flex flex-col min-h-screen sticky top-0 max-h-screen">
      <div className="px-5 py-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-9 h-9 rounded-lg bg-teal-500 grid place-items-center font-display font-bold text-white text-lg overflow-hidden">
          {hospital.logo_url ? <img src={hospital.logo_url} alt="" className="w-full h-full object-cover" /> : "+"}
        </div>
        <div>
          <div className="font-display font-bold leading-tight">{hospital.name || "MediCare"}</div>
          <div className="text-[11px] text-teal-100/60 tracking-wide uppercase">{user?.role || "Hospital Admin"}</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.section}>
            <div className="px-3 mb-1.5 text-[11px] uppercase tracking-wider text-teal-100/40">
              {group.section}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                        isActive
                          ? "bg-teal-500 text-white font-medium"
                          : "text-teal-100/70 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <span className="w-5 text-center">{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    {!item.live && (
                      <span className="text-[9px] uppercase tracking-wide bg-white/10 text-teal-100/60 px-1.5 py-0.5 rounded">
                        Soon
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-white/10 text-[11px] text-teal-100/50">
        v3.0 · All modules live
      </div>
    </aside>
  );
}
