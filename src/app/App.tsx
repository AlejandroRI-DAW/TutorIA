import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { StudentChatPage } from "./pages/StudentChatPage";
import { TeacherDashboardPage } from "./pages/TeacherDashboardPage";
import { TeacherStudentDetailPage } from "./pages/TeacherStudentDetailPage";
import { TeacherSubjectsPage } from "./pages/TeacherSubjectsPage";
import { StudentProgressPage } from './pages/StudentProgressPage';
import { StudentJoinPage } from "./pages/StudentJoinPage";
import { StudentDashboardPage } from "./pages/StudentDashboardPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/profesor/asignaturas" element={<TeacherSubjectsPage />} />
        <Route path="/profesor/dashboard/:subjectName" element={<TeacherDashboardPage />} />
        {/* Rutas Públicas */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Rutas de Alumno */}
        <Route path="/alumno/dashboard" element={<StudentDashboardPage />} />
        <Route path="/alumno/chat" element={<StudentChatPage />} />
        <Route path="/alumno/chat/:subjectName" element={<StudentChatPage />} />
        <Route path="/alumno/progreso" element={<StudentProgressPage />} />
        <Route path="/alumno/unirse" element={<StudentJoinPage />} />
        
        {/* Rutas de Profesor */} 
        <Route path="/profesor/asignaturas" element={<TeacherSubjectsPage />} />
        <Route path="/profesor/panel" element={<TeacherDashboardPage />} />
        <Route path="/profesor/panel/:subjectName" element={<TeacherDashboardPage />} />
        <Route path="/profesor/alumno/:sessionId" element={<TeacherStudentDetailPage />} />

        {/* Comodín (SIEMPRE AL FINAL) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}