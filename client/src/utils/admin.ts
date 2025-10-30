import axios from "axios";

const adminAPI = axios.create({
  baseURL: process.env.NEXT_PUBLIC_PRODUCT_SERVICE + "/admin",
  withCredentials: true, // send auth cookie
});

export default adminAPI;
