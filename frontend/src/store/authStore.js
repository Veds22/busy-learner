import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useAIChatStore } from './aiChatStore'

function clearAIChatMemory() {
  useAIChatStore.getState().clear()
  useAIChatStore.persist.clearStorage()
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      dark: false,
      setAuth: (token, user) => {
        clearAIChatMemory()
        set({ token, user })
      },
      setAccessToken: (token) => set({ token }),
      logout: () => {
        clearAIChatMemory()
        set({ token: null, user: null })
      },
      toggleDark: () => set({ dark: !get().dark }),
    }),
    { name: 'bl-auth' },
  ),
)