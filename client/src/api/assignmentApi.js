import axiosClient from './axiosClient';

export const assignmentApi = {
  create: (data) => axiosClient.post('/assignments', data),
  getDetail: (id) => axiosClient.get(`/assignments/${id}`),
  update: (id, data) => axiosClient.put(`/assignments/${id}`, data),
  delete: (id) => axiosClient.delete(`/assignments/${id}`),
  getSubmissions: (id) => axiosClient.get(`/assignments/${id}/submissions`)
};

export default assignmentApi;