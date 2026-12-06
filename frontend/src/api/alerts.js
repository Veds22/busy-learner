import api from './axios'
export const getAlerts    = ()    => api.get('/alerts/inactivity')
export const dismissAlert = (eId) => api.post(`/alerts/inactivity/${eId}/dismiss`)