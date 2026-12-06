import api from './axios'
export const getDashboardStats = () => api.get('/dashboard/stats')
export const getWeeklyChart    = () => api.get('/dashboard/completions-chart')