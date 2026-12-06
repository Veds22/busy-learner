import api from './axios'
export const getProgress    = (cId)      => api.get(`/courses/${cId}/progress`)
export const completeLesson = (cId, lId) => api.post(`/courses/${cId}/lessons/${lId}/complete`)