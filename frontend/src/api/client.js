import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

// Attach the login token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    // Session missing/expired -> go to the login page
    if (err.response?.status === 401 && window.location.pathname !== "/login") {
      localStorage.removeItem("token");
      localStorage.removeItem("currentUser");
      window.location.href = "/login";
      return new Promise(() => {});
    }
    const message =
      err.response?.data?.message ||
      (err.code === "ERR_NETWORK"
        ? "Could not reach the backend. Is it running on port 5000?"
        : err.message);
    return Promise.reject(new Error(message));
  }
);

export default client;
