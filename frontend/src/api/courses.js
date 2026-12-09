import api from './axios'
export const getCourses    = (params) => api.get('/courses/', { params })
export const getCourse     = (id)     => api.get(`/courses/${id}`)
export const createCourse  = (data)   => api.post('/courses/', data)
export const updateCourse  = (id, d)  => api.patch(`/courses/${id}`, d)
export const publishCourse = (id)     => api.patch(`/courses/${id}/status`, { status: 'published' })
export const archiveCourse = (id)     => api.patch(`/courses/${id}/status`, { status: 'archived' })
export const restoreCourse = (id)     => api.patch(`/courses/${id}/status`, { status: 'draft' })