import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Hash, Plus, Clock, BookOpen, LogOut, LayoutDashboard, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function StudentDashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [code, setCode] = useState('');

  const studentId = sessionStorage.getItem('userId');
  const studentName = sessionStorage.getItem('userName');

  const loadData = async () => {
    if (!studentId) return navigate('/');
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3000/api/student/dashboard-data/${studentId}`);
      const data = await res.json();
      setSubjects(data.subjects || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);
const [historial, setHistorial] = useState([]);

useEffect(() => {
  const fetchHistorial = async () => {
    const email = sessionStorage.getItem('userEmail');
    const subject = sessionStorage.getItem('currentSubject') || 'General';
    try {
      const res = await fetch(`http://localhost:3000/api/alumno/historial?email=${email}&subject=${subject}`);
      const data = await res.json();
      setHistorial(data);
    } catch (error) {
      console.error("Error cargando historial");
    }
  };
  fetchHistorial();
}, []);
  const handleJoin = async () => {
    if (!code) return;
    const res = await fetch('http://localhost:3000/api/subjects/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, code: code.toUpperCase() })
    });
    if (res.ok) {
      setCode('');
      setShowJoinModal(false);
      loadData();
    } else {
      alert("Código no válido");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        
        {/* HEADER */}
        <header className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <LayoutDashboard className="text-blue-600 w-8 h-8" /> Mis Clases
            </h1>
            <p className="text-gray-500 mt-1">Hola, {studentName}. Selecciona una clase para estudiar.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowJoinModal(true)}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
            >
              <Plus className="w-5 h-5" /> Unirse a clase
            </button>
            <button onClick={() => { sessionStorage.clear(); navigate('/'); }} className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </header>

        {/* GRID DE ASIGNATURAS */}
        {subjects.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-16 text-center">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900">Aún no estás en ninguna clase</h3>
            <p className="text-gray-500 mt-2">Pide el código a tu profesor para empezar a aprender con la IA.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((sub) => (
              <motion.div 
                key={sub.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-blue-50 text-blue-600 p-3 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  {sub.status === 'pending' && (
                    <span className="bg-orange-50 text-orange-600 text-[10px] font-bold px-2 py-1 rounded-lg uppercase flex items-center gap-1 border border-orange-100">
                      <Clock className="w-3 h-3" /> Pendiente
                    </span>
                  )}
                </div>
                
                <h3 className="text-lg font-bold text-gray-900 mb-1">{sub.name}</h3>
                <p className="text-sm text-gray-400 mb-6 font-medium">Código: {sub.code}</p>

                {sub.status === 'accepted' ? (
                  <button
                    onClick={() => {
                      // 1. Guardamos en sesión como respaldo
                      sessionStorage.setItem('currentSubject', sub.name);
                      // 2. Navegamos a la URL dinámica que definiste en App.tsx
                      // Usamos encodeURIComponent por si el nombre tiene espacios o acentos
                      navigate(`/alumno/chat/${encodeURIComponent(sub.name)}`);
                    }}
                    className="w-full bg-gray-900 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 transition-all"
                  >
                    <MessageSquare className="w-4 h-4" /> Entrar al Chat
                  </button>
                ) : (
                  <div className="w-full bg-gray-100 text-gray-400 py-3 rounded-2xl font-bold text-center text-sm">
                    Esperando al profesor...
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
          
        {/* MODAL PARA UNIRSE (FLOTANTE) */}
        <AnimatePresence>
          {showJoinModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl relative"
              >
                <button onClick={() => setShowJoinModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
                <div className="text-center">
                  <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Hash className="w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Nueva clase</h2>
                  <p className="text-sm text-gray-500 mt-1 mb-6">Introduce el código de acceso</p>
                  
                  <input 
                    type="text" 
                    placeholder="CÓDIGO" 
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-blue-500 outline-none text-center text-xl font-black tracking-widest mb-4"
                  />
                  
                  <button onClick={handleJoin} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg">
                    Unirse ahora
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </div>
    
  );
  
}