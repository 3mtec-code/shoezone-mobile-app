import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { BASE_URL, REQUEST_TIMEOUT_MS } from '@/config';
import { ApiError, ApiResponse } from '@/types/api';

const TOKEN_KEY = 'shoezone_auth_token';

type UnauthorizedCallback = () => void;
let onUnauthorizedCallback: UnauthorizedCallback | null = null;

export function registerUnauthorizedHandler(cb: UnauthorizedCallback | null): void {
  onUnauthorizedCallback = cb;
}

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Ignore storage delete errors during cleanup
  }
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) => Promise.reject(error)
);

function createApiError(
  status: number,
  message: string,
  errors: Record<string, string> = {},
  isNetworkError = false,
  isTimeout = false
): ApiError {
  return {
    status,
    message,
    errors,
    isNetworkError,
    isTimeout,
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    // Timeout error
    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return Promise.reject(
        createApiError(0, 'The server took too long to respond.', {}, false, true)
      );
    }

    // Network unreachable / WAMP stopped / wrong IP
    if (!error.response) {
      return Promise.reject(
        createApiError(
          0,
          'Cannot connect to the server. Check your Wi-Fi and make sure WAMP is running.',
          {},
          true,
          false
        )
      );
    }

    const { status, data } = error.response;
    const serverMessage = data?.message ?? '';
    const serverErrors = data?.errors ?? {};

    if (status === 401) {
      await clearStoredToken();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
      return Promise.reject(
        createApiError(
          401,
          serverMessage || 'Your session has expired. Please log in again.',
          serverErrors
        )
      );
    }

    if (status === 403) {
      return Promise.reject(
        createApiError(403, serverMessage || 'You do not have permission to do this.', serverErrors)
      );
    }

    if (status === 400 || status === 422) {
      return Promise.reject(
        createApiError(status, serverMessage || 'Please check your input.', serverErrors)
      );
    }

    if (status >= 500) {
      return Promise.reject(
        createApiError(status, 'Server error. Please try again.', serverErrors)
      );
    }

    return Promise.reject(
      createApiError(status, serverMessage || 'Something went wrong. Please try again.', serverErrors)
    );
  }
);

export function extractErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const maybeMsg = (err as { message?: unknown }).message;
    if (typeof maybeMsg === 'string' && maybeMsg.trim().length > 0) {
      return maybeMsg;
    }
  }
  return 'An unexpected error occurred. Please try again.';
}

export function isApiError(err: unknown): err is ApiError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    'message' in err &&
    'isNetworkError' in err
  );
}
