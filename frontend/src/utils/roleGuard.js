export const isInstructor = (user) => user?.role === 'instructor'
export const isLearner    = (user) => user?.role === 'learner'

export function requireRole(user, role, fallback = '/dashboard') {
  if (user?.role !== role) return fallback
  return null
}