import api from './axios'
export const getInstructorStats = ()    => api.get('/stats/me')
export const getCourseStats     = (cId) => api.get(`/stats/courses/${cId}`)
export const getActivityLog     = (p)   => api.get('/activity-log/', { params: p })