import api, { authApi } from './axios'
export const login    = (data) => authApi.post('/auth/login', data)
export const register = (data) => authApi.post('/auth/register', {
  ...data,
  full_name: data.full_name ?? data.name,
})
export const me       = ()     => api.get('/auth/me')
export const logout   = ()     => authApi.post('/auth/logout')