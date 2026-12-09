import api from './axios'
export const enroll     = (courseId) => api.post('/enrollments/', { course_id: courseId })
export const myEnrolled = ()     => api.get('/enrollments/me')
export const bulkEnroll = (data) => api.post('/enrollments/bulk', data)
export const exportCSV  = (courseId) => api.get(`/enrollments/course/${courseId}/progress.csv`, { responseType: 'blob' })
export const getCourseEnrollments = (courseId, query = '') =>
  api.get(`/enrollments/course/${courseId}/learners`, {
    params: query ? { q: query } : undefined,
  })
export const removeCourseEnrollment = (courseId, enrollmentId) =>
  api.delete(`/enrollments/course/${courseId}/learners/${enrollmentId}`)