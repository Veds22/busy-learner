import api, { apiBaseURL } from './axios'
export const getLessons     = (cId)        => api.get(`/courses/${cId}/lessons/`)
export const getLesson      = (cId, lId)   => api.get(`/courses/${cId}/lessons/${lId}`)
export const getLessonBookmark = (cId, lId) =>
  api.get(`/courses/${cId}/lessons/${lId}/bookmark`)
export const saveLessonBookmark = (cId, lId) =>
  api.put(`/courses/${cId}/lessons/${lId}/bookmark`)
export const removeLessonBookmark = (cId, lId) =>
  api.delete(`/courses/${cId}/lessons/${lId}/bookmark`)
export const createLesson   = (cId, data)  => api.post(`/courses/${cId}/lessons/`, data)
export const updateLesson   = (cId, lId, d)=> api.patch(`/courses/${cId}/lessons/${lId}`, d)
export const deleteLesson   = (cId, lId)   => api.delete(`/courses/${cId}/lessons/${lId}`)
export const getLessonResources = (cId, lId) =>
  api.get(`/courses/${cId}/lessons/${lId}/resources`)
export const uploadLessonResource = (cId, lId, file) => {
  const form = new FormData()
  form.append('file', file)
  return api.post(`/courses/${cId}/lessons/${lId}/resources`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
export const downloadLessonResource = (cId, lId, resourceId) =>
  api.get(`/courses/${cId}/lessons/${lId}/resources/${resourceId}`, { responseType: 'blob' })
export const deleteLessonResource = (cId, lId, resourceId) =>
  api.delete(`/courses/${cId}/lessons/${lId}/resources/${resourceId}`)
export const createLessonResourceLink = (cId, lId, data) =>
  api.post(`/courses/${cId}/lessons/${lId}/resources/links`, data)
export const lessonResourceViewUrl = (cId, lId, resourceId) =>
  `${apiBaseURL}/courses/${cId}/lessons/${lId}/resources/${resourceId}?inline=true`
export const reorderLessons = (cId, lessonIds) => api.put(`/courses/${cId}/lessons/reorder`, { lesson_ids: lessonIds })