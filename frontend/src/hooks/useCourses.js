import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as coursesApi from '../api/courses'

export function useCourses(params, enabled = true) {
  return useQuery({
    queryKey: ['courses', params],
    queryFn:  () => coursesApi.getCourses(params).then((r) => r.data),
    enabled,
  })
}

export function useCourse(id) {
  return useQuery({
    queryKey: ['course', id],
    queryFn:  () => coursesApi.getCourse(id).then((r) => r.data),
    enabled:  !!id,
  })
}

export function usePublishCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => coursesApi.publishCourse(id),
    onSuccess: (response, id) => {
      qc.setQueryData(['course', id], response.data)
      return qc.invalidateQueries({ queryKey: ['courses'] })
    },
  })
}

export function useArchiveCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => coursesApi.archiveCourse(id),
    onSuccess: (response, id) => {
      qc.setQueryData(['course', id], response.data)
      return qc.invalidateQueries({ queryKey: ['courses'] })
    },
  })
}

export function useRestoreCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => coursesApi.restoreCourse(id),
    onSuccess: (response, id) => {
      qc.setQueryData(['course', id], response.data)
      return qc.invalidateQueries({ queryKey: ['courses'] })
    },
  })
}

export function useCreateCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => coursesApi.createCourse(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}