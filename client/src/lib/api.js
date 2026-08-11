import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  // Keeps cookie-based authentication working if the API issues a session
  // cookie. Bearer-token authentication continues to work unchanged.
  withCredentials: true,
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('yashbiz_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const apiError = (error) => error.response?.data?.message || 'Something went wrong. Please try again.';
export default api;
