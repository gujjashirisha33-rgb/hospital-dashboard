import client from "./client";
import axios from "axios";

// Private (dashboard) assistant - token attached automatically by client
export const askAssistant = (question) =>
  client.post("/assistant/chat", { question }).then((r) => r.data);

// Public (landing page) assistant - plain axios, no token needed
const base = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const askPublicAssistant = (question) =>
  axios.post(`${base}/assistant/public`, { question }).then((r) => r.data);
