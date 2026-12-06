import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as coursesApi from '../api/courses'

export function useCourses(params) {
  return useQuery({
    queryKey: ['courses', params],
    queryFn:  () => coursesApi.getCourses(params).then((r) => r.data),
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
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}

export function useArchiveCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => coursesApi.archiveCourse(id),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}

export function useRestoreCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => coursesApi.restoreCourse(id),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}

export function useCreateCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => coursesApi.createCourse(data),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['courses'] }),
  })
}