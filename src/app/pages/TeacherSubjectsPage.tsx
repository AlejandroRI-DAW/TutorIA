import { useState, useEffect } from 'react';
// Añadimos LogOut a los iconos
import { Plus, Users, Check, X, Copy, BookOpen, Hash, LogOut, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

interface Subject {
  _id: string;
  name: string;
  code: string;
}

interface PendingStudent {
  _id: string;
  name: string;
  subjects: {
    subjectId: {
      _id: string;
      name: string;
    };
    status: string;
  }[];
}

export function TeacherSubjectsPage() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [pendingStudents, setPendingStudents] = useState<PendingStudent[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  
 const teacherId = sessionStorage.getItem('userId');
const teacherName = sessionStorage.getItem('userName') || 'Profesor';

  const fetchDashboard = async () => {
    if (!teacherId) return;
    try {
      const res = await fetch(`http://localhost:3000/api/teacher/pending-requests/${teacherId}`);
      const data = await res.json();
      setSubjects(data.subjects || []);
      setPendingStudents(data.students || []);
    } catch (error) {
      console.error("Error al cargar dashboard:", error);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  // --- FUNCIÓN DE CERRAR SESIÓN ---
  const handleLogout = () => {
  sessionStorage.clear(); // Limpia solo la pestaña actual
  navigate('/');
};
  const createSubject = async () => {
    if (!newSubjectName || !teacherId) return;
    try {
      const response = await fetch('http://localhost:3000/api/subjects/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newSubjectName, teacherId })
      });
      if (response.ok) {
        setNewSubjectName('');
        fetchDashboard(); 
      }
    } catch (error) {
      console.error("Error al crear:", error);
    }
  };

  const handleAction = async (studentId: string, subjectId: string, action: 'accept' | 'reject') => {
    await fetch(`http://localhost:3000/api/subjects/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, subjectId })
    });
    fetchDashboard();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* BARRA SUPERIOR DE PERFIL Y LOGOUT */}
        <div className="flex justify-end items-center gap-4 mb-2">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <UserIcon className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-sm font-bold text-gray-700">{teacherName}</span>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all font-bold text-sm border border-red-100"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>

        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Gestión de Asignaturas</h1>
            <p className="text-gray-500">Crea clases y gestiona el acceso de tus alumnos</p>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <input 
              type="text" 
              placeholder="Nombre de la asignatura..." 
              className="flex-1 px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
            />
            <button onClick={createSubject} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-sm">
              <Plus className="w-5 h-5" /> Crear
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
              <BookOpen className="w-5 h-5 text-blue-600" /> Mis Clases
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjects.map((sub) => (
  <motion.div 
    key={sub._id} 
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={() => navigate(`/profesor/dashboard/${sub.name}`)} // Redirigimos usando el nombre
    className="cursor-pointer bg-white p-6 rounded-2xl shadow-sm border border-gray-100 group hover:border-blue-500 transition-all hover:shadow-md"
  >
    <div className="flex justify-between items-start mb-4">
      <h3 className="text-lg font-bold text-gray-900 uppercase tracking-wide group-hover:text-blue-600 transition-colors">
        {sub.name}
      </h3>
      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-black tracking-widest flex items-center gap-1 border border-blue-100">
        <Hash className="w-3 h-3" /> {sub.code}
      </span>
    </div>
    <button 
      onClick={(e) => {
        e.stopPropagation(); // Evitamos que entre al dashboard al copiar el código
        navigator.clipboard.writeText(sub.code);
      }}
      className="text-xs text-gray-400 flex items-center gap-1 hover:text-blue-600 transition-colors font-medium"
    >
      <Copy className="w-3 h-3" /> Copiar código
    </button>
  </motion.div>
))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
              <Users className="w-5 h-5 text-orange-500" /> Solicitudes Pendientes
            </h2>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {pendingStudents.length === 0 ? (
                  <p className="text-sm text-gray-400 italic bg-gray-100 p-4 rounded-xl text-center">No hay solicitudes nuevas.</p>
                ) : (
                  pendingStudents.map((student) => {
                    const pendingSub = student.subjects.find(s => s.status === 'pending');
                    return (
                      <motion.div 
                        layout 
                        initial={{ opacity: 0, x: 20 }} 
                        animate={{ opacity: 1, x: 0 }} 
                        exit={{ opacity: 0, scale: 0.9 }}
                        key={student._id} 
                        className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between"
                      >
                        <div className="overflow-hidden">
                          <p className="font-bold text-gray-900 text-sm truncate">{student.name}</p>
                          <p className="text-[10px] text-gray-500 uppercase font-bold">Para: {pendingSub?.subjectId.name}</p>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button 
                            onClick={() => handleAction(student._id, pendingSub?.subjectId._id || '', 'accept')}
                            className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-600 hover:text-white transition-all shadow-sm border border-green-100"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleAction(student._id, pendingSub?.subjectId._id || '', 'reject')}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all shadow-sm border border-red-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}