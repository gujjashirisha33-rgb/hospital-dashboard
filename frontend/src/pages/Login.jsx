import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHospitalBrand, login, setSession } from "../api/auth.js";

export default function Login() {
  const brand = getHospitalBrand();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(email, password);
      setSession(data);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink grid place-items-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-11 h-11 rounded-xl bg-teal-500 grid place-items-center font-display font-bold text-white text-xl overflow-hidden">
            {brand.logo_url ? <img src={brand.logo_url} alt="" className="w-full h-full object-cover" /> : "+"}
          </div>
          <div>
            <div className="text-[11px] text-teal-100/60 tracking-wide uppercase">Hospital Admin</div>
          </div>
        </div>

        <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl p-8 space-y-4">
          <h1 className="font-display font-bold text-lg text-center">Sign in</h1>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>
          )}

          <label className="block">
            <span className="block text-xs font-medium text-ink/60 mb-1">Email</span>
            <input
              type="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@medicare.com"
              className="w-full px-4 py-2.5 rounded-lg border border-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-ink/60 mb-1">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-lg border border-teal-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="w-full py-2.5 rounded-lg bg-teal-500 text-white font-semibold hover:bg-teal-600 disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
