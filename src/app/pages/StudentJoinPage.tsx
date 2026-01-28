import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hash, Send, Clock, CheckCircle2, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

export function StudentJoinPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [requestStatus, setRequestStatus] = useState<'none' | 'pending' | 'accepted'>('none');

  const studentId = localStorage.getItem('userId');
  const studentName = localStorage.getItem('userName');

  const checkStatus = async () => {
    const res = await fetch(`http://localhost:3000/api/student/subjects/${studentId}`);
    const data = await res.json();
    if (data.subjects && data.subjects.length > 0) {
      const lastStatus = data.subjects[0].status; // Tomamos la última solicitud
      setRequestStatus(lastStatus);
      if (lastStatus === 'accepted') navigate('/alumno/chat');
    }
  };

  useEffect(() => { checkStatus(); }, []);

  const handleJoin = async () => {
    if (!code) return;
    setLoading(true);
    const res = await fetch('http://localhost:3000/api/subjects/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, code: code.toUpperCase() })
    });
    if (res.ok) setRequestStatus('pending');
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Hash className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">¡Hola, {studentName}!</h1>
          <p className="text-gray-500 text-sm mt-1">Introduce el código para unirte a una asignatura</p>
        </div>

        {requestStatus === 'none' && (
          <div className="space-y-4">
            <input 
              type="text" 
              placeholder="CÓDIGO (Ej: AB1234)" 
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-blue-500 outline-none text-center text-xl font-black tracking-widest transition-all"
            />
            <button 
              onClick={handleJoin}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
            >
              {loading ? "Enviando..." : "Solicitar acceso"} <Send className="w-4 h-4" />
            </button>
          </div>
        )}

        {requestStatus === 'pending' && (
          <div className="text-center p-6 bg-orange-50 rounded-2xl border border-orange-100">
            <Clock className="w-12 h-12 text-orange-500 mx-auto mb-3 animate-pulse" />
            <h3 className="font-bold text-orange-800">Solicitud Enviada</h3>
            <p className="text-sm text-orange-600 mt-1">Tu profesor debe aceptarte para que puedas empezar a usar el Chat IA.</p>
            <button onClick={checkStatus} className="mt-4 text-xs font-bold text-orange-700 underline">Actualizar estado</button>
          </div>
        )}

        <button 
          onClick={() => { localStorage.clear(); navigate('/'); }}
          className="w-full mt-8 flex items-center justify-center gap-2 text-gray-400 hover:text-red-500 transition-colors text-sm font-medium"
        >
          <LogOut className="w-4 h-4" /> Cerrar sesión
        </button>
      </motion.div>
    </div>
  );
}