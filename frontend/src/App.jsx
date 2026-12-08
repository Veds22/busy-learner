import React, { useEffect } from 'react'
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
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6" id="main-content">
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
      <AIWidget />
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