import api from './axios'
export const getThreads = (courseId, lessonId) =>
  api.get(`/courses/${courseId}/discussions/`, { params: { lesson_id: lessonId } })
export const createThread = (courseId, data) =>
  api.post(`/courses/${courseId}/discussions/`, data)
export const getThread = (courseId, threadId) =>
  api.get(`/courses/${courseId}/discussions/${threadId}`)
export const createPost = (courseId, threadId, data) =>
  api.post(`/courses/${courseId}/discussions/${threadId}/posts`, data)
export const deletePost = (courseId, threadId, postId) =>
  api.delete(`/courses/${courseId}/discussions/${threadId}/posts/${postId}`)