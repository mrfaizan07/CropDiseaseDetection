import API from './api.js';

export const loginUser = async (email, password) => {
  const response = await API.post('/auth/login', { email, password });
  return response.data;
};

export const registerUser = async (payload) => {
  const response = await API.post('/auth/register', payload);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await API.get('/auth/me');
  return response.data;
};

export const updateProfile = async (data) => {
  const response = await API.put('/auth/update', data);
  return response.data;
};

export const changePassword = async (data) => {
  const response = await API.put('/auth/change-password', data);
  return response.data;
};

export const requestPasswordReset = async (email) => {
  const response = await API.post('/auth/forgot-password', { email });
  return response.data;
};

export const confirmPasswordReset = async (data) => {
  const response = await API.post('/auth/reset-password', data);
  return response.data;
};
