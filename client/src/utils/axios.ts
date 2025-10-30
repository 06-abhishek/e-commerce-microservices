import axios from "axios";

// AUTH SERVICE
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_AUTH_SERVICE,
  withCredentials: true, // important to send cookies
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // queue requests while refreshing
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post("/refresh_token"); // cookie-based refresh
        isRefreshing = false;
        processQueue(null);
        return api(originalRequest); // retry original request
      } catch (err) {
        isRefreshing = false;
        processQueue(err, null);
        if (typeof window !== "undefined") {
          window.location.href = "/auth/login";
        }
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

const instance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_ADDRESS_SERVICE,
  withCredentials: true,
});

export default instance;
