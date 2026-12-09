import React, { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Sidebar from './components/layout/Sidebar'
import Navbar from './components/layout/Navbar'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AIWidget from './components/ai/AIWidget'

import LandingPage       from './pages/landing/LandingPage'
import LoginPage         from './pages/auth/LoginPage'
import RegisterPage      from './pages/auth/RegisterPage'
import DashboardPage     from './pages/dashboard/DashboardPage'
import CourseListPage    from './pages/courses/CourseListPage'
import CourseDetailPage  from './pages/courses/CourseDetailPage'
import CourseCreatePage  from './pages/courses/CourseCreatePage'
import CourseStatsPage   from './pages/courses/CourseStatsPage'
import LessonPage        from './pages/lessons/LessonPage'
import LessonEditorPage  from './pages/lessons/LessonEditorPage'
import MyCoursesPage     from './pages/enrollments/MyCoursesPage'
import BulkEnrollPage    from './pages/enrollments/BulkEnrollPage'
import DiscussionsPage   from './pages/discussions/DiscussionsPage'
import AlertsPage        from './pages/alerts/AlertsPage'
import InstructorStatsPage from './pages/stats/InstructorStatsPage'

function AppLayout() {
  const isLearner = useAuthStore((s) => s.user?.role === 'learner')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => window.localStorage.getItem('busy-learner-sidebar-collapsed') === 'true',
  )
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    window.localStorage.setItem('busy-learner-sidebar-collapsed', String(sidebarCollapsed))
  }, [sidebarCollapsed])

  useEffect(() => {
    if (!mobileSidebarOpen) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileSidebarOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileSidebarOpen])

  return (
    <div className="flex h-[100dvh] min-h-0 overflow-hidden">
      {mobileSidebarOpen && (
        <button
          className="fixed inset-0 z-40 bg-zinc-950/40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar
          sidebarOpen={mobileSidebarOpen}
          onToggleSidebar={() => setMobileSidebarOpen((open) => !open)}
        />
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6" id="main-content">
          <Routes>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"          element={<DashboardPage />} />
            <Route path="courses"            element={<CourseListPage />} />
            <Route path="courses/new"        element={<CourseCreatePage />} />
            <Route path="courses/:id"        element={<CourseDetailPage />} />
            <Route path="courses/:id/stats"  element={<CourseStatsPage />} />
            <Route path="courses/:courseId/lessons/:lessonId" element={<LessonPage />} />
            <Route path="courses/:courseId/lessons/:lessonId/edit" element={<LessonEditorPage />} />
            <Route path="my-courses"         element={<MyCoursesPage />} />
            <Route path="enroll/bulk"        element={<BulkEnrollPage />} />
            <Route path="discussions"        element={<DiscussionsPage />} />
            <Route path="alerts"             element={<AlertsPage />} />
            <Route path="stats"              element={<InstructorStatsPage />} />
            <Route path="*"                  element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
      {isLearner && <AIWidget />}
    </div>
  )
}

export default function App() {
  const dark = useAuthStore((s) => s.dark)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <Routes>
      <Route path="/"         element={<LandingPage />} />
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/*" element={<ProtectedRoute><AppLayout /></ProtectedRoute>} />
    </Routes>
  )
}