import apiClient from './client';

export const createGrievance = async (formData) => {
  const { data } = await apiClient.post('/grievances', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return data;
};

export const getMyGrievances = async () => {
  const { data } = await apiClient.get('/grievances/mine');
  return data;
};

export const getAllGrievances = async (params) => {
  const { data } = await apiClient.get('/grievances', { params });
  return data;
};

export const getGrievanceById = async (id) => {
  const { data } = await apiClient.get(`/grievances/${id}`);
  return data;
};

export const updateGrievanceStatus = async (id, statusData) => {
  const config = statusData instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
  const { data } = await apiClient.patch(`/grievances/${id}/status`, statusData, config);
  return data;
};

export const assignGrievance = async (id, payload = {}) => {
  const { data } = await apiClient.patch(`/grievances/${id}/assign`, payload);
  return data;
};

export const trackPublicGrievance = async (id) => {
  const { data } = await apiClient.get(`/grievances/track/${encodeURIComponent(id.trim())}`);
  return data;
};

export const addComment = async (id, text) => {
  const { data } = await apiClient.post(`/grievances/${id}/comments`, { text });
  return data;
};

export const rateGrievance = async (id, rating) => {
  const { data } = await apiClient.post(`/grievances/${id}/rate`, { rating });
  return data;
};
