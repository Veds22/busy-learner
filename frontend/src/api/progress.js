import api from './axios'
export const getProgress    = (enrollmentId) => api.get(`/enrollments/${enrollmentId}/progress`)
export const completeLesson = (enrollmentId, lessonId) =>
  api.post(`/enrollments/${enrollmentId}/complete`, { lesson_id: lessonId })