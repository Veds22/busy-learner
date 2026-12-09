import axios from 'axios'
import { useAuthStore } from '../store/authStore'

const apiOrigin = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
export const apiBaseURL = apiOrigin
  ? (apiOrigin.endsWith('/api') ? apiOrigin : `${apiOrigin}/api`)
  : '/api'

const api = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((cfg) => {
  const token = useAuthStore.getState().token
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(err)
  },
)

export default api