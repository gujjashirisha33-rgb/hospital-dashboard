import client from "./client";

export const login = (email, password) =>
  client.post("/auth/login", { email, password }).then((r) => r.data);
export const me = () => client.get("/auth/me").then((r) => r.data);
export const getHospitals = () => client.get("/auth/hospitals").then((r) => r.data);
export const switchHospital = (hospital_id) =>
  client.post("/auth/switch-hospital", { hospital_id }).then((r) => {
    setSession(r.data);
    return r.data;
  });

// Small helpers so any component can know who's logged in
export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("currentUser"));
  } catch {
    return null;
  }
};
export const setSession = ({ token, user }) => {
  localStorage.setItem("token", token);
  localStorage.setItem("currentUser", JSON.stringify(user));
};

export const getHospitalBrand = () => {
  try {
    const user = JSON.parse(localStorage.getItem("currentUser") || "null");
    return user?.hospital || { name: "MediCare", logo_url: null, theme_color: null };
  } catch {
    return { name: "MediCare", logo_url: null, theme_color: null };
  }
};
export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("currentUser");
  window.location.href = "/login";
};
