import axiosClient from './axiosClient';

export const adminApi = {
  getDashboard: () => axiosClient.get('/admin/dashboard'),
  getUsers: (params) => axiosClient.get('/admin/users', { params }),
  createUser: (data) => axiosClient.post('/admin/users', data),
  updateUser: (id, data) => axiosClient.put(`/admin/users/${id}`, data),
  resetUserPassword: (id, newPassword) => axiosClient.patch(`/admin/users/${id}/reset-password`, { newPassword }),
  toggleUserLock: (id, isLocked) => axiosClient.patch(`/admin/users/${id}/lock`, { isLocked }),
  getSubjects: () => axiosClient.get('/admin/subjects'),
  createSubject: (data) => axiosClient.post('/admin/subjects', data),
  updateSubject: (id, data) => axiosClient.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id) => axiosClient.delete(`/admin/subjects/${id}`),
  getCourses: (params) => axiosClient.get('/admin/courses', { params }),
  createCourse: (data) => axiosClient.post('/admin/courses', data),
  updateCourse: (id, data) => axiosClient.patch(`/admin/courses/${id}`, data),
  transferStudents: (fromId, data) => axiosClient.post(`/admin/courses/${fromId}/transfer`, data),
  deleteCourse: (id) => axiosClient.delete(`/admin/courses/${id}`)
};

export default adminApi;