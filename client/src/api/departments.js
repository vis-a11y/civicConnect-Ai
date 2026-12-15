import apiClient from './client';

export const getDepartments = async () => {
  const { data } = await apiClient.get('/departments');
  return data;
};

export const createDepartment = async (deptData) => {
  const { data } = await apiClient.post('/departments', deptData);
  return data;
};

export const updateDepartment = async (id, deptData) => {
  const { data } = await apiClient.patch(`/departments/${id}`, deptData);
  return data;
};
