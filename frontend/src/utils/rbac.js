// Which pages each role may open. Admin + Super Admin see everything.
export const ROLE_ACCESS = {
  Admin: "*",
  "Super Admin": "*",
  Doctor: ["/dashboard", "/patients", "/appointments", "/beds", "/diagnostics", "/prescriptions", "/reports"],
  Receptionist: ["/dashboard", "/patients", "/doctors", "/departments", "/appointments", "/beds", "/billing"],
  Pharmacist: ["/dashboard", "/pharmacy", "/prescriptions", "/reports"],
  "Lab Technician": ["/dashboard", "/diagnostics", "/reports"],
};

export function canAccess(role, path) {
  const allowed = ROLE_ACCESS[role];
  if (!allowed) return false;
  if (allowed === "*") return true;
  // "/patients/5" should match "/patients"
  return allowed.some((p) => path === p || path.startsWith(p + "/"));
}
