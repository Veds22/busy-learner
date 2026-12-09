import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const apiOrigin = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
export const apiBaseURL = apiOrigin
  ? (apiOrigin.endsWith('/api') ? apiOrigin : `${apiOrigin}/api`)
  : '/api'

const api = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

export const authApi = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

let refreshRequest = null

api.interceptors.request.use((cfg) => {
  const token = useAuthStore.getState().token
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const originalRequest = err.config
    const requestUrl = originalRequest?.url ?? ''
    const authEndpoint = /^\/auth\/(login|register|refresh|logout|token)(?:\/|$)/.test(requestUrl)

    if (err.response?.status !== 401 || !originalRequest || authEndpoint) {
      return Promise.reject(err)
    }

    if (originalRequest._retry) {
      useAuthStore.getState().logout()
      if (window.location.pathname !== '/login') window.location.href = '/login'
      return Promise.reject(err)
    }

    if (!useAuthStore.getState().token) return Promise.reject(err)

    originalRequest._retry = true
    try {
      if (!refreshRequest) {
        refreshRequest = authApi.post('/auth/refresh')
          .finally(() => { refreshRequest = null })
      }
      const { data } = await refreshRequest
      useAuthStore.getState().setAccessToken(data.access_token)
      originalRequest.headers = originalRequest.headers ?? {}
      originalRequest.headers.Authorization = `Bearer ${data.access_token}`
      return api(originalRequest)
    } catch (refreshError) {
      useAuthStore.getState().logout()
      if (window.location.pathname !== '/login') window.location.href = '/login'
      return Promise.reject(refreshError)
    }
  },
)

export default api