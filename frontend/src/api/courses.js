import api from './axios'
export const getCourses    = (params) => api.get('/courses', { params })
export const getCourse     = (id)     => api.get(`/courses/${id}`)
export const createCourse  = (data)   => api.post('/courses', data)
export const updateCourse  = (id, d)  => api.patch(`/courses/${id}`, d)
export const publishCourse = (id)     => api.post(`/courses/${id}/publish`)
export const archiveCourse = (id)     => api.post(`/courses/${id}/archive`)
export const restoreCourse = (id)     => api.post(`/courses/${id}/restore`)