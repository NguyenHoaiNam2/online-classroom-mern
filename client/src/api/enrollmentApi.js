import axiosClient from './axiosClient';

export const enrollmentApi = {
  getMyCourses: () => axiosClient.get('/enrollments/my-courses'),
  enroll: (courseId) => axiosClient.post('/enrollments', { courseId }),
  toggleProgress: (courseId, materialId) => axiosClient.patch(`/enrollments/${courseId}/progress`, { materialId }),
  dropCourse: (courseId) => axiosClient.delete(`/enrollments/${courseId}`)
};

export default enrollmentApi;