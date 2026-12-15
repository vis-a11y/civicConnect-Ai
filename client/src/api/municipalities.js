import apiClient from "./client";

export const getMunicipalities = async (includeAll = false) => {
  const query = includeAll ? `all=true&_t=${Date.now()}` : `_t=${Date.now()}`;
  const response = await apiClient.get(`/municipalities?${query}`);
  return response.data;
};

export const createMunicipality = async (municipalityData) => {
  const response = await apiClient.post('/municipalities', municipalityData);
  return response.data;
};

export const updateMunicipality = async (id, municipalityData) => {
  const response = await apiClient.patch(`/municipalities/${id}`, municipalityData);
  return response.data;
};
