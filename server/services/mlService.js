import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

const RENDER_ML_URL = 'https://pythoncropdisease.onrender.com/predict';
const LOCAL_ML_URL = 'http://127.0.0.1:5001/predict';

const getCandidateEndpoints = () => {
  if (process.env.ML_API_URL) {
    return Array.from(new Set([process.env.ML_API_URL, LOCAL_ML_URL]));
  }
  if (process.env.NODE_ENV !== 'production') {
    return [LOCAL_ML_URL, RENDER_ML_URL];
  }
  return [RENDER_ML_URL, LOCAL_ML_URL];
};

const callMlEndpoint = async (url, imagePath, timeoutMs = 45000) => {
  const formData = new FormData();
  formData.append('image', fs.createReadStream(imagePath));
  const response = await axios.post(url, formData, {
    headers: { ...formData.getHeaders() },
    timeout: timeoutMs
  });
  return response.data;
};

export const predictDiseaseReal = async (imagePath) => {
  const endpoints = getCandidateEndpoints();

  for (let i = 0; i < endpoints.length; i++) {
    const url = endpoints[i];
    const isLast = i === endpoints.length - 1;
    const timeoutMs = url === LOCAL_ML_URL ? 25000 : 45000;

    try {
      return await callMlEndpoint(url, imagePath, timeoutMs);
    } catch (error) {
      const status = error.response?.status;
      const data = error.response?.data;

      if (status === 400 && data && typeof data === 'object' && data.error === 'UNSUPPORTED_CROP') {
        return data;
      }

      console.error(`ML API error (${url}):`, error.message);

      if (isLast && data && typeof data === 'object') {
        return data;
      }
    }
  }

  return {
    success: false,
    error: 'ML_SERVICE_ERROR',
    message: 'Prediction service temporarily unavailable',
    solution: 'Please try again shortly or ensure the Python ML service is running.'
  };
};

export const predictMultipleReal = async (imagePaths) => {
  const results = [];
  for (let i = 0; i < imagePaths.length; i++) {
    const prediction = await predictDiseaseReal(imagePaths[i]);
    results.push(prediction);
  }
  return results;
};
