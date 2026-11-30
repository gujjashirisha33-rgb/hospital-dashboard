import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import Login from "./pages/Login.jsx";
import Landing from "./pages/Landing.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Patients from "./pages/Patients.jsx";
import PatientDetail from "./pages/PatientDetail.jsx";
import Doctors from "./pages/Doctors.jsx";
import Departments from "./pages/Departments.jsx";
import Appointments from "./pages/Appointments.jsx";
import BedManagement from "./pages/BedManagement.jsx";
import Pharmacy from "./pages/Pharmacy.jsx";
import Diagnostics from "./pages/Diagnostics.jsx";
import Billing from "./pages/Billing.jsx";
import Prescriptions from "./pages/Prescriptions.jsx";
import Reports from "./pages/Reports.jsx";
import POS from "./pages/POS.jsx";
import Users from "./pages/Users.jsx";
import Settings from "./pages/Settings.jsx";
import { getCurrentUser } from "./api/auth.js";
import { canAccess } from "./utils/rbac.js";
import AssistantWidget from "./components/AssistantWidget.jsx";
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx";

// Gate: not logged in -> login page; logged in but role can't open this page -> dashboard
function Protected({ children }) {
  const user = getCurrentUser();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  if (!canAccess(user.role, pathname)) return <Navigate to="/dashboard" replace />;
  return children;
}

function Layout({ children }) {
  const { theme } = useTheme();
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main
          className={`flex-1 p-6 lg:p-8 transition-colors duration-300 ${
            theme === "green" ? "bg-teal-700" : "bg-white"
          }`}
        >
          {children}
        </main>
        <AssistantWidget mode="private" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="*"
          element={
            <Protected>
              <Layout>
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/patients" element={<Patients />} />
                  <Route path="/patients/:id" element={<PatientDetail />} />
                  <Route path="/doctors" element={<Doctors />} />
                  <Route path="/departments" element={<Departments />} />
                  <Route path="/appointments" element={<Appointments />} />
                  <Route path="/beds" element={<BedManagement />} />
                  <Route path="/pharmacy" element={<Pharmacy />} />
                  <Route path="/diagnostics" element={<Diagnostics />} />
                  <Route path="/billing" element={<Billing />} />
                  <Route path="/prescriptions" element={<Prescriptions />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/pos" element={<POS />} />
                  <Route path="/users" element={<Users />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Layout>
            </Protected>
          }
        />
      </Routes>
    </ThemeProvider>
  );
}