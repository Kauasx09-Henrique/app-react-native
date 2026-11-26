import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'XXX';
export async function apiRequest(endpoint, options = {}) {
  const token = await AsyncStorage.getItem('@NexoTempo:token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.erro || 'Nao foi possivel concluir a operacao.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}