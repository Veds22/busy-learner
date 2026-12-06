import { create } from 'zustand'

export const useAlertStore = create((set) => ({
  alerts: [],
  setAlerts: (alerts) => set({ alerts }),
  dismiss: (enrollmentId) =>
    set((s) => ({ alerts: s.alerts.filter((a) => a.enrollment_id !== enrollmentId) })),
}))