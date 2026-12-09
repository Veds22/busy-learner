import api from './axios'
export const login    = (data) => api.post('/auth/login', data)
export const register = (data) => api.post('/auth/register', {
  ...data,
  full_name: data.full_name ?? data.name,
})
export const me       = ()     => api.get('/auth/me')