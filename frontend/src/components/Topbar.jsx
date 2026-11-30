import { useEffect, useRef, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { getCurrentUser, getHospitalBrand, getHospitals, logout, switchHospital } from "../api/auth.js";
import { globalSearch } from "../api/search.js";
import { useTheme } from "../context/ThemeContext.jsx";
import HospitalSwitcher from "./HospitalSwitcher.jsx";

const TITLES = {
  "/dashboard": "Dashboard",
  "/patients": "Patients",
  "/doctors": "Doctors",
  "/departments": "Departments",
  "/appointments": "Appointments",
  "/diagnostics": "Diagnostics",
  "/beds": "Bed Management",
  "/pharmacy": "Pharmacy",
  "/billing": "Billing & Payments",
  "/prescriptions": "Prescriptions",
  "/reports": "Reports",
  "/users": "Users",
  "/settings": "Settings",
};

const ROLE_BADGE = {
  "Super Admin": "bg-red-50 text-red-700",
  Admin: "bg-purple-50 text-purple-700",
  Doctor: "bg-teal-50 text-teal-700",
  Receptionist: "bg-blue-50 text-blue-700",
  Pharmacist: "bg-amber-50 text-amber-700",
  "Lab Technician": "bg-pink-50 text-pink-700",
};

export default function Topbar() {
  const { pathname } = useLocation();
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  const user = getCurrentUser();
  const hospital = getHospitalBrand();
  const title = TITLES[pathname] || (pathname.startsWith("/patients/") ? "Patient details" : hospital.name || "MediCare");
  const [menuOpen, setMenuOpen] = useState(false);
  const [hospitals, setHospitals] = useState([]);
  const [switching, setSwitching] = useState(false);
  const menuRef = useRef(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (user?.role !== "Super Admin") return;
    getHospitals().then(setHospitals).catch(() => setHospitals([]));
  }, [user?.id, user?.role, user?.hospital_id]);

  const changeHospital = async (e) => {
    const hospitalId = Number(e.target.value);
    if (!hospitalId || hospitalId === Number(user?.hospital_id)) return;
    setSwitching(true);
    try {
      await switchHospital(hospitalId);
      window.location.reload();
    } catch (err) {
      window.alert(err.message);
      setSwitching(false);
    }
  };

  // ---- Global search ----
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    const t = setTimeout(() => {
      globalSearch(q).then(setResults).catch(() => setResults(null));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) { setResults(null); setQ(""); }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const clearSearch = () => { setQ(""); setResults(null); };
  const hasResults = results && (results.patients.length || results.doctors.length || results.medicines.length);

  return (
    <header className="h-16 bg-white border-b border-teal-100 flex items-center justify-between gap-4 px-6 lg:px-8 sticky top-0 z-10">
      <div className="shrink-0 flex items-center gap-4">
        <HospitalSwitcher />
        <div>
          <h1 className="font-display font-bold text-lg leading-tight">{title}</h1>
          <p className="text-xs text-ink/50">{today}</p>
        </div>
      </div>

      {/* Global search */}
      <div className="relative flex-1 max-w-md hidden md:block" ref={searchRef}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search patients, doctors, medicines…  "
          className="w-full px-4 py-2 rounded-lg border border-teal-100 bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        {results && (
          <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-teal-100 shadow-lg overflow-hidden max-h-96 overflow-y-auto">
            {!hasResults && (
              <div className="px-4 py-6 text-center text-sm text-ink/50">No matches for "{q}"</div>
            )}
            {results.patients.length > 0 && (
              <div>
                <div className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wider text-ink/40">Patients</div>
                {results.patients.map((p) => (
                  <Link key={p.id} to={`/patients/${p.id}`} onClick={clearSearch}
                    className="block px-4 py-2 hover:bg-teal-50 text-sm">
                    <span className="font-medium">{p.first_name} {p.last_name}</span>
                    <span className="text-ink/50 ml-2 text-xs">{p.phone || ""}</span>
                  </Link>
                ))}
              </div>
            )}
            {results.doctors.length > 0 && (
              <div>
                <div className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wider text-ink/40">Doctors</div>
                {results.doctors.map((d) => (
                  <Link key={d.id} to="/doctors" onClick={clearSearch}
                    className="block px-4 py-2 hover:bg-teal-50 text-sm">
                    <span className="font-medium">Dr. {d.first_name} {d.last_name}</span>
                    <span className="text-ink/50 ml-2 text-xs">{d.specialization || ""}</span>
                  </Link>
                ))}
              </div>
            )}
            {results.medicines.length > 0 && (
              <div className="pb-2">
                <div className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wider text-ink/40">Medicines</div>
                {results.medicines.map((m) => (
                  <Link key={m.id} to="/pharmacy" onClick={clearSearch}
                    className="block px-4 py-2 hover:bg-teal-50 text-sm">
                    <span className="font-medium">{m.name}</span>
                    <span className="text-ink/50 ml-2 text-xs">stock: {m.stock_quantity}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        title={theme === "green" ? "Switch to white background" : "Switch to green background"}
        aria-label="Toggle background color"
        className="shrink-0 w-9 h-9 rounded-full border border-teal-100 grid place-items-center hover:bg-teal-50 transition-colors text-base"
      >
        {theme === "green" ? "☀️" : "🌿"}
      </button>

      {/* Current user + logout */}
      <div className="relative shrink-0" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-teal-50 transition-colors"
        >
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium leading-tight flex items-center gap-2 justify-end">
              {user?.name || "—"}
              {user && user.role !== user.name && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${ROLE_BADGE[user.role] || "bg-gray-100 text-gray-600"}`}>
                  {user.role}
                </span>
              )}
            </div>
            <div className="text-xs text-ink/50">{user?.email || ""}</div>
          </div>
          <div className="w-9 h-9 rounded-full bg-teal-500 text-white grid place-items-center font-semibold">
            {(user?.name || "?").charAt(0).toUpperCase()}
          </div>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" className={`text-ink/40 transition-transform ${menuOpen ? "rotate-180" : ""}`}>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-teal-100 shadow-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-teal-50">
              <div className="text-sm font-medium">{user?.name}</div>
              <div className="text-xs text-ink/50">{user?.email}</div>
            </div>
            {user?.role === "Super Admin" && hospitals.length > 1 && (
              <label className="block px-4 py-3 border-b border-teal-50">
                <span className="block text-[10px] uppercase tracking-wide text-ink/40 mb-1">Hospital</span>
                <select
                  value={user?.hospital_id || ""}
                  onChange={changeHospital}
                  disabled={switching}
                  className="w-full rounded-md border border-teal-100 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {hospitals.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            )}
            <button
              onClick={logout}
              className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}