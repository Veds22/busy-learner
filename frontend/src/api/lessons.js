import api from './axios'
export const getLessons     = (cId)        => api.get(`/courses/${cId}/lessons/`)
export const getLesson      = (cId, lId)   => api.get(`/courses/${cId}/lessons/${lId}`)
export const createLesson   = (cId, data)  => api.post(`/courses/${cId}/lessons/`, data)
export const updateLesson   = (cId, lId, d)=> api.patch(`/courses/${cId}/lessons/${lId}`, d)
export const deleteLesson   = (cId, lId)   => api.delete(`/courses/${cId}/lessons/${lId}`)
export const reorderLessons = (cId, lessonIds) => api.put(`/courses/${cId}/lessons/reorder`, { lesson_ids: lessonIds })