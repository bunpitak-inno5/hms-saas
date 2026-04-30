import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { tokenStorage } from '../utils/tokenStorage';
import { enqueueSnackbar } from 'notistack';

const getBaseURL = (): string => {
  return `${import.meta.env.VITE_API_URL ?? ''}`;
};

const ApiService = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });

  failedQueue = [];
};

// Request interceptor for adding auth token
ApiService.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError): Promise<AxiosError> => {
    return Promise.reject(error);
  }
);

const VERSION_HEADER = 'x-app-version';

function checkAppVersion(response: AxiosResponse) {
  const serverVersion = response.headers?.[VERSION_HEADER];
  if (typeof serverVersion !== 'string' || !serverVersion) return;
  const clientVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
  if (clientVersion && serverVersion !== clientVersion) {
    window.dispatchEvent(new CustomEvent('app-version-update', { detail: { serverVersion } }));
  }
}

// Response interceptor for handling errors and token refresh
ApiService.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    checkAppVersion(response);
    return response;
  },
  async (error: AxiosError): Promise<AxiosResponse> => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean; };

    // Don't retry on login/refresh endpoints
    if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return ApiService(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = tokenStorage.getRefreshToken();

      if (!refreshToken) {
        // No refresh token, redirect to login
        tokenStorage.clearAll();
        enqueueSnackbar('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง', { variant: 'warning' });
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
        return Promise.reject(error);
      }

      try {
        // Try to refresh token
        const response = await axios.post(`${getBaseURL()}/auth/refresh`, { refreshToken });
        const { accessToken } = response.data;

        tokenStorage.setAccessToken(accessToken);

        // Update Authorization header
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }

        processQueue(null);
        isRefreshing = false;

        // Retry the original request
        return ApiService(originalRequest);
      } catch (refreshError) {
        processQueue(error);
        isRefreshing = false;

        // Refresh failed, clear tokens and redirect to login
        tokenStorage.clearAll();
        enqueueSnackbar('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง', { variant: 'warning' });
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default ApiService;
