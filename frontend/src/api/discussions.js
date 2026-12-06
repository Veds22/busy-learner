import api from './axios'
export const getThreads  = (lId)       => api.get(`/lessons/${lId}/threads`)
export const createThread= (lId, data) => api.post(`/lessons/${lId}/threads`, data)
export const getPosts    = (tId)        => api.get(`/threads/${tId}/posts`)
export const createPost  = (tId, data) => api.post(`/threads/${tId}/posts`, data)
export const deletePost  = (pId)        => api.delete(`/posts/${pId}`)