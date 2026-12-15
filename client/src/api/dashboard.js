import apiClient from './client';

export const getPublicMetrics = async () => {
  const { data } = await apiClient.get('/dashboard/public');
  return data;
};

export const getDashboardSummary = async () => {
  const { data } = await apiClient.get('/dashboard');
  return data;
};

export const getAdminMetrics = async (params) => {
  const { data } = await apiClient.get('/dashboard/admin/metrics', { params });
  return data;
};

export const getDepartmentPerformance = async (params) => {
  const { data } = await apiClient.get('/dashboard/admin/performance', { params });
  return data;
};

export const manualOverrideRoute = async (grievanceId, targetDepartment, note = '') => {
  const { data } = await apiClient.post('/dashboard/admin/override', { grievanceId, targetDepartment, note });
  return data;
};
