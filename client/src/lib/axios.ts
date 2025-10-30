import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_AUTH_SERVICE,
  withCredentials: true, // send cookies (auth_token, refresh_token)
});

// 🔁 Interceptor: Auto refresh on 401 errors
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        await axios.post(
          `${process.env.NEXT_PUBLIC_AUTH_SERVICE}/refresh_token`,
          {},
          { withCredentials: true }
        );
        return api(originalRequest);
      } catch (err) {
        console.error("Refresh token expired or invalid");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
