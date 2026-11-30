import { useEffect, useRef, useState } from "react";
import { getCurrentUser, getHospitals, getHospitalBrand, switchHospital } from "../api/auth.js";

export default function HospitalSwitcher() {
  const user = getCurrentUser();
  const hospital = getHospitalBrand();
  const [hospitals, setHospitals] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const dropdownRef = useRef(null);

  // Only show for Super Admin
  if (user?.role !== "Super Admin") return null;

  useEffect(() => {
    getHospitals()
      .then(data => {
        // Remove duplicates by ID
        const unique = [];
        const seen = new Set();
        data.forEach(h => {
          if (!seen.has(h.id)) {
            unique.push(h);
            seen.add(h.id);
          }
        });
        setHospitals(unique);
      })
      .catch(() => setHospitals([]));
  }, [user?.id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleSwitchHospital = async (hospitalId) => {
    if (hospitalId === user?.hospital_id) {
      setIsOpen(false);
      return;
    }
    setIsSwitching(true);
    try {
      await switchHospital(hospitalId);
      window.location.reload();
    } catch (err) {
      alert("Failed to switch hospital: " + err.message);
      setIsSwitching(false);
    }
  };

  if (!hospitals.length || hospitals.length < 2) return null;

  const currentHospital = hospitals.find((h) => h.id === user?.hospital_id);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Switcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isSwitching}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-teal-200 bg-teal-50/50 hover:bg-teal-100 transition-colors disabled:opacity-50 text-sm font-medium text-teal-700"
        title="Switch hospital (Super Admin only)"
      >
        <span className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-teal-600"></span>
          {currentHospital?.name || hospital.name || "Hospital"}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-lg border border-teal-100 shadow-lg overflow-hidden z-20">
          <div className="px-3 py-2 bg-teal-50 border-b border-teal-100">
            <span className="text-[11px] uppercase tracking-wider text-teal-700 font-semibold">
              Select Hospital
            </span>
          </div>
          <ul className="py-1">
            {hospitals.map((h) => (
              <li key={h.id}>
                <button
                  onClick={() => handleSwitchHospital(h.id)}
                  disabled={isSwitching}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors disabled:opacity-50 ${
                    h.id === user?.hospital_id
                      ? "bg-teal-100 text-teal-700 font-medium"
                      : "hover:bg-teal-50 text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {h.id === user?.hospital_id && (
                      <span className="text-teal-600">✓</span>
                    )}
                    <span>{h.name}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="px-3 py-2 bg-teal-50 border-t border-teal-100 text-[10px] text-teal-600">
            You can switch hospitals anytime
          </div>
        </div>
      )}
    </div>
  );
}
