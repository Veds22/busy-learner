import api from './axios'
export const getAlerts    = ()    => api.get('/alerts/me')
export const dismissAlert = (enrollmentId) => api.post(`/enrollments/${enrollmentId}/dismiss-alert`)