import apiClient from './client';

export const login = async (credentials) => {
  const { data } = await apiClient.post('/auth/login', credentials);
  return data;
};

export const register = async (userData) => {
  const { data } = await apiClient.post('/auth/register', userData);
  return data;
};

export const getProfile = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data;
};

export const updateProfile = async (profileData) => {
  const { data } = await apiClient.patch('/auth/profile', profileData);
  return data;
};

export const changePassword = async (passwordData) => {
  const { data } = await apiClient.patch('/auth/password', passwordData);
  return data;
};

export const getAllUsers = async () => {
  const { data } = await apiClient.get('/auth/users');
  return data;
};

export const updateUserRole = async (userId, role) => {
  const { data } = await apiClient.patch(`/auth/users/${userId}/role`, { role });
  return data;
};

export const updateUserByAdmin = async (userId, updates) => {
  const { data } = await apiClient.patch(`/auth/users/${userId}`, updates);
  return data;
};
