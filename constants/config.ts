import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;

export const API_BASE_URL =
  extra?.apiUrl && typeof extra.apiUrl === 'string' && extra.apiUrl.length > 0
    ? extra.apiUrl
    : 'https://eduductor-final-api.onrender.com/api';
