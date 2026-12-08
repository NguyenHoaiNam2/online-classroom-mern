import axiosClient from './axiosClient';

export const courseApi = {
  getSubjects: () => axiosClient.get('/courses/subjects'),
  getMyTeaching: () => axiosClient.get('/courses/my-teaching'),
  create: (data) => axiosClient.post('/courses', data),
  update: (id, data) => axiosClient.put(`/courses/${id}`, data),
  toggleLive: (id, isLive) => axiosClient.patch(`/courses/${id}/live`, { isLive }),
  delete: (id) => axiosClient.delete(`/courses/${id}`),
  getDetail: (id) => axiosClient.get(`/courses/${id}`),
  getCourses: (params) => axiosClient.get('/courses', { params }),
  addMaterial: (id, formData) => axiosClient.post(`/courses/${id}/materials`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteMaterial: (id, matId) => axiosClient.delete(`/courses/${id}/materials/${matId}`),
  addAnnouncement: (id, content) => axiosClient.post(`/courses/${id}/announcements`, { content }),
  getStudents: (id) => axiosClient.get(`/courses/${id}/students`),
  downloadMaterial: (id, matId) => axiosClient.get(`/courses/${id}/materials/${matId}/download`),
  getMessages: (id) => axiosClient.get(`/courses/${id}/messages`)
};

export default courseApi;