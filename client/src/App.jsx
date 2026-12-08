import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSubjects from './pages/admin/AdminSubjects';
import AdminCourses from './pages/admin/AdminCourses';

// Teacher pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherCourses from './pages/teacher/TeacherCourses';
import TeacherOpenCourse from './pages/teacher/TeacherOpenCourse';
import TeacherCourseDetail from './pages/teacher/TeacherCourseDetail';
import TeacherSchedule from './pages/teacher/TeacherSchedule';
import TeacherQuizBuilder from './pages/teacher/TeacherQuizBuilder';
import TeacherGrading from './pages/teacher/TeacherGrading';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentCourses from './pages/student/StudentCourses';
import StudentRegisterCourses from './pages/student/StudentRegisterCourses';
import StudentSchedule from './pages/student/StudentSchedule';
import StudentCourseDetail from './pages/student/StudentCourseDetail';
import StudentAssignmentDetail from './pages/student/StudentAssignmentDetail';

export default function App() {
  return (
    <Routes>
      {/* Public Routes (NO /register route) */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Admin Protected Shell */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<Layout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="subjects" element={<AdminSubjects />} />
          <Route path="courses" element={<AdminCourses />} />
        </Route>
      </Route>

      {/* Teacher Protected Shell */}
      <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
        <Route path="/teacher" element={<Layout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="open-course" element={<TeacherOpenCourse />} />
          <Route path="courses" element={<TeacherCourses />} />
          <Route path="courses/:id" element={<TeacherCourseDetail />} />
          <Route path="courses/:courseId/quiz/new" element={<TeacherQuizBuilder />} />
          <Route path="assignments/:id/grading" element={<TeacherGrading />} />
          <Route path="assignments/:id/submissions" element={<TeacherGrading />} />
          <Route path="schedule" element={<TeacherSchedule />} />
        </Route>
      </Route>

      {/* Student Protected Shell */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student" element={<Layout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="register-courses" element={<StudentRegisterCourses />} />
          <Route path="courses" element={<StudentCourses />} />
          <Route path="courses/:id" element={<StudentCourseDetail />} />
          <Route path="assignments/:id" element={<StudentAssignmentDetail />} />
          <Route path="schedule" element={<StudentSchedule />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}