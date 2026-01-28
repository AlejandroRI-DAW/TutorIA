import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, TrendingUp, BookOpen, CheckCircle2, 
  Clock, MessageSquare, ArrowRight 
} from 'lucide-react';
import { motion } from 'framer-motion';

export function StudentProgressPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState({ porcentaje: 0, temasVistos: [] });
  const [historial, setHistorial] = useState([]); // Estado para los chats antiguos
  const [loading, setLoading] = useState(true);
  
  const userEmail = sessionStorage.getItem('userEmail') || 'anonimo';
  const currentSubject = location.state?.subjectName || 
                         sessionStorage.getItem('currentSubject') || 
                         'General';

  useEffect(() => {
    const fetchData = async () => {
      if (userEmail === 'anonimo') return;
      setLoading(true);
      try {
        // 1. Cargar estadísticas de progreso
        const resProgreso = await fetch(`http://localhost:3000/api/alumno/progreso?email=${userEmail}&subject=${currentSubject}`);
        const dataProgreso = await resProgreso.json();
        setStats(dataProgreso);

        // 2. Cargar historial de chats
        const resHistorial = await fetch(`http://localhost:3000/api/alumno/historial?email=${userEmail}&subject=${currentSubject}`);
        if (resHistorial.ok) {
  const dataHistorial = await resHistorial.json();
  console.log("Email enviado:", userEmail);
  console.log("Asignatura enviada:", currentSubject);
  console.log("Datos recibidos del servidor:", dataHistorial); // <--- MIRA ESTO EN LA CONSOLA (F12)
  setHistorial(dataHistorial);
}
      } catch (error) {
        console.error("Error al cargar datos:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userEmail, currentSubject]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        
        <button 
          onClick={() => navigate(`/alumno/chat/${encodeURIComponent(currentSubject)}`)}
          className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors mb-6 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Volver al Tutor
        </button>

        <header className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Mi Progreso Académico</h1>
          <p className="text-gray-500 mt-2">Seguimiento detallado para <span className="text-blue-600 font-bold uppercase">{currentSubject}</span></p>
        </header>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Cargando datos de {currentSubject}...</div>
        ) : (
          <>
            {/* TARJETAS DE STATS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <motion.div whileHover={{ y: -5 }} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-sm font-medium text-gray-500">Comprensión Global</p>
                <p className="text-2xl font-bold text-gray-900">{stats.porcentaje}%</p>
              </motion.div>

              <motion.div whileHover={{ y: -5 }} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                </div>
                <p className="text-sm font-medium text-gray-500">Temas Tocados</p>
                <p className="text-2xl font-bold text-gray-900">{stats.temasVistos ? stats.temasVistos.length : 0}</p>
              </motion.div>

              <motion.div whileHover={{ y: -5 }} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mb-4">
                  <BookOpen className="w-6 h-6 text-purple-600" />
                </div>
                <p className="text-sm font-medium text-gray-500">Asignatura</p>
                <p className="text-md font-bold text-gray-900 truncate uppercase">{currentSubject}</p>
              </motion.div>
            </div>

            {/* TEMAS ANALIZADOS */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" />
                Temas analizados
              </h2>
              {stats.temasVistos && stats.temasVistos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {stats.temasVistos.map((tema, index) => (
                    <div key={index} className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700 font-medium capitalize">{tema}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 italic text-center py-4">No hay temas detectados aún.</p>
              )}
            </div>

            {/* HISTORIAL DE CONSULTAS */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <MessageSquare className="text-blue-600 w-5 h-5" /> Historial de Chats
              </h3>
              <div className="space-y-4">
  {historial.length > 0 ? (
    historial.map((chat: any) => (
      <motion.div 
        key={chat._id} 
        whileHover={{ scale: 1.01 }}
        onClick={() => navigate(`/alumno/chat/${encodeURIComponent(currentSubject)}`, { 
          state: { 
            oldMessages: chat.messages,
            chatId: chat.sessionId // <--- IMPORTANTE: Pasamos el ID para retomar la misma charla
          } 
        })}
        className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-300 cursor-pointer transition-all group"
      >
        <div className="flex items-center gap-4">
          <div className="bg-white p-3 rounded-xl shadow-sm text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-gray-800 line-clamp-1">
              {/* Buscamos el primer mensaje del estudiante para que sirva de título */}
              {chat.messages.find((m: any) => m.type === 'student')?.content.substring(0, 50) || "Consulta de estudio"}...
            </p>
            <p className="text-xs text-gray-400">
              {new Date(chat.updatedAt).toLocaleDateString()} • {chat.messages.length} mensajes
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 transition-colors" />
      </motion.div>
    ))
  ) : (
    <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-2xl">
      <p className="text-gray-400 italic">No hay chats antiguos todavía en {currentSubject}.</p>
    </div>
  )}
</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}