import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  timeout: 30000
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isLoginRequest = requestUrl.includes('/auth/login');

    if ((status === 401 || status === 403) && !isLoginRequest) {
      const isMeCheckOnHome =
        requestUrl.includes('/auth/me') && window.location.pathname === '/';

      if (typeof unauthorizedHandler === 'function') {
        const handler = unauthorizedHandler;
        setTimeout(() => handler({ redirect: !isMeCheckOnHome }), 120);
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (!isMeCheckOnHome && window.location.pathname !== '/login') {
          setTimeout(() => window.location.assign('/login'), 120);
        }
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
