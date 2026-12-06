import { useAuthStore } from '../store/authStore'
import { isInstructor, isLearner } from '../utils/roleGuard'

export function useAuth() {
  const { user, token, setAuth, logout, dark, toggleDark } = useAuthStore()
  return {
    user, token, setAuth, logout, dark, toggleDark,
    isInstructor: isInstructor(user),
    isLearner:    isLearner(user),
  }
}