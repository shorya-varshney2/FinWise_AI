import axios from 'axios';

export const AUTH_TOKEN_KEY = 'finwise_auth_token_v1';
export const AUTH_EXPIRED_EVENT = 'finwise:auth-expired';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isCredentialSubmission = /\/auth\/(?:login|register)\/?$/.test(url);

    if (
      typeof window !== 'undefined' &&
      error.response?.status === 401 &&
      !isCredentialSubmission
    ) {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  },
);

export default apiClient;
