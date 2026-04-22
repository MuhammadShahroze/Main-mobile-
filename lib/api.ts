import axios, { AxiosError, AxiosInstance } from 'axios';

import { API_BASE_URL } from '@/constants/config';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';

let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

const normalizeResponse = <T>(payload: unknown): ApiResponse<T> => {
  if (
    payload &&
    typeof payload === 'object' &&
    'success' in (payload as Record<string, unknown>)
  ) {
    return payload as ApiResponse<T>;
  }

  return {
    success: true,
    data: payload as T,
  };
};

export const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse>;
    if (axiosError.response?.data?.error) {
      return axiosError.response.data.error;
    }
    if (axiosError.message) {
      return axiosError.message;
    }
  }
  return 'Something went wrong. Please try again.';
};

export const apiGet = async <T>(path: string, params?: Record<string, unknown>) => {
  const response = await apiClient.get<unknown>(path, { params });
  return normalizeResponse<T>(response.data);
};

export const apiPost = async <T, B = unknown>(path: string, body?: B) => {
  const response = await apiClient.post<unknown>(path, body);
  return normalizeResponse<T>(response.data);
};

export const apiPut = async <T, B = unknown>(path: string, body?: B) => {
  const response = await apiClient.put<unknown>(path, body);
  return normalizeResponse<T>(response.data);
};

export const apiDelete = async <T>(path: string) => {
  const response = await apiClient.delete<unknown>(path);
  return normalizeResponse<T>(response.data);
};
