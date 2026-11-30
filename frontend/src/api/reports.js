import client from "./client";

export const getReportSummary = () => client.get("/reports/summary").then((r) => r.data);
