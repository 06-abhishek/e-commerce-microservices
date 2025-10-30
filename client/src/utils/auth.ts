import { api } from "./axios";

export const signup = (data: any) => api.post("/signup", data);
export const login = (data: any) => api.post("/login", data);
export const sendOtp = (data: any) => api.post("/send_otp", data);
export const verifyOtp = (data: any) => api.post("/verify_otp", data);
export const resetPassword = (data: any) => api.post("/reset_password", data);
export const logout = () => api.post("/logout");
export const getSession = () => api.get("/session");
