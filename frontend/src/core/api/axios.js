// CORE – the one Axios instance every module uses.
// Attaches "Authorization: Bearer <token>" and logs out on 401.
import axios from 'axios';

export const TOKEN_KEY = 'festflow_token';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginCall = err.config?.url?.includes('/auth/login') || err.config?.url?.includes('/auth/register');
    if (err.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('festflow:logout'));
    }
    return Promise.reject(err);
  }
);

// { error: { code, message } } -> readable message
export const errorMessage = (err) =>
  err?.response?.data?.error?.message || (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : err?.message) || 'Something went wrong.';
export const errorCode = (err) => err?.response?.data?.error?.code;

export default api;
