import axios from 'axios';

const axiosInstance = axios.create({
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor – attach auth headers or logging here
axiosInstance.interceptors.request.use(
  config => config,
  error => Promise.reject(error),
);

// Response interceptor – global error normalisation
axiosInstance.interceptors.response.use(
  response => response,
  error => {
    if (axios.isCancel(error)) {
      // Silently swallow cancellation errors
      return Promise.reject(error);
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
