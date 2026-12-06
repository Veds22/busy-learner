import api from './axios'
export const enroll     = (cId)  => api.post(`/courses/${cId}/enroll`)
export const myEnrolled = ()     => api.get('/enrollments/me')
export const bulkEnroll = (data) => api.post('/enrollments/bulk', data)
export const exportCSV  = (cId)  => api.get(`/enrollments/${cId}/export`, { responseType: 'blob' })