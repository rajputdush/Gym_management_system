import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("ic_token");
  if (token) config.headers["auth-token"] = token;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const msg = err?.response?.data?.message || err?.response?.data?.error || "";
    if (status === 401 || (status === 403 && msg.toLowerCase().includes("inactive"))) {
      localStorage.removeItem("ic_token");
      localStorage.removeItem("ic_user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

export default client;
