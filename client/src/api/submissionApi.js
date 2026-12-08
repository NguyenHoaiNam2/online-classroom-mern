import axiosClient from './axiosClient';

export const submissionApi = {
  create: (data) => axiosClient.post('/submissions', data, data instanceof FormData ? {
    headers: { 'Content-Type': 'multipart/form-data' }
  } : {}),
  getDetail: (id) => axiosClient.get(`/submissions/${id}`),
  download: (id) => axiosClient.get(`/submissions/${id}/download`),
  grade: (id, data) => axiosClient.patch(`/submissions/${id}/grade`, data)
};

export default submissionApi;