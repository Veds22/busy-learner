import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export const useAIChatStore = create(
  persist(
    (set) => ({
      conversations: {},
      addMessage: (key, message) => set((state) => ({
        conversations: {
          ...state.conversations,
          [key]: [...(state.conversations[key] ?? []), message],
        },
      })),
      updateAssistantMessage: (key, content, streaming) => set((state) => {
        const messages = state.conversations[key] ?? []
        const last = messages[messages.length - 1]
        const nextMessages = last?.role === 'assistant' && last.streaming
          ? [...messages.slice(0, -1), { ...last, content, streaming }]
          : [...messages, { role: 'assistant', content, streaming }]

        return {
          conversations: {
            ...state.conversations,
            [key]: nextMessages,
          },
        }
      }),
      clear: () => set({ conversations: {} }),
    }),
    {
      name: 'bl-ai-conversations',
      storage: createJSONStorage(() => {
        if (typeof window === 'undefined') return undefined
        return window.sessionStorage
      }),
    },
  ),
)
