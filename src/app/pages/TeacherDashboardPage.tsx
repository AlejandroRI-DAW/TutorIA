import { useEffect, useState } from 'react';
import { 
  Users, LogOut, MessageSquare, Activity, ChevronRight, BarChart3, 
  ArrowLeft, Upload, FileText, Trash2, BookOpen, AlertTriangle, X, CheckCircle2 
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

// --- COMPONENTE TOAST (Notificaciones de éxito) ---
function Toast({ message, isOpen, onClose }: { message: string, isOpen: boolean, onClose: () => void }) {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(onClose, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 100, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, scale: 0.9 }}
          className="fixed bottom-8 right-8 z-[110] flex items-center gap-3 bg-gray-900 text-white px-6 py-4 rounded-2xl shadow-2xl border border-white/10"
        >
          <div className="bg-green-500 p-1.5 rounded-full">
            <CheckCircle2 size={18} className="text-white" />
          </div>
          <span className="font-bold text-sm tracking-wide">{message}</span>
          <button onClick={onClose} className="ml-2 text-gray-400 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// --- COMPONENTE DEL MODAL DE CONFIRMACIÓN ---
function ConfirmModal({ isOpen, onClose, onConfirm, title, message }: any) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-white rounded-[32px] p-8 shadow-2xl border border-gray-100 max-w-sm w-full z-10 relative"
          >
            <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mb-6">
                <AlertTriangle className="text-red-500 w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed mb-8">{message}</p>
              <div className="flex gap-3 w-full">
                <button onClick={onClose} className="flex-1 px-4 py-4 bg-gray-100 text-gray-700 rounded-2xl font-bold hover:bg-gray-200 transition-all">
                  Cancelar
                </button>
                <button 
                  onClick={() => { onConfirm(); onClose(); }}
                  className="flex-1 px-4 py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function TeacherDashboardPage() {
  const navigate = useNavigate();
  const { subjectName } = useParams(); 
  const [students, setStudents] = useState<any[]>([]);
  const [stats, setStats] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // --- ESTADOS PARA MODALES Y NOTIFICACIONES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<string | null>(null);
  const [toast, setToast] = useState({ show: false, message: "" });

  const showSuccess = (msg: string) => {
    setToast({ show: true, message: msg });
  };

  const fetchFiles = async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/admin/files/${encodeURIComponent(subjectName || '')}`);
      const data = await res.json();
      setFiles(data);
    } catch (err) {
      console.error("Error cargando archivos:", err);
    }
  };

  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    try {
      const res = await fetch(`http://localhost:3000/api/admin/files/${encodeURIComponent(fileToDelete)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchFiles();
        showSuccess("Documento eliminado correctamente");
      } else {
        alert("Error al eliminar el archivo");
      }
    } catch (err) {
      alert("Error de conexión");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('subject', subjectName || '');
    formData.append('file', file);
    try {
      const res = await fetch('http://localhost:3000/api/admin/upload-pdf', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        fetchFiles();
        showSuccess("¡Archivo subido y procesado!");
      } else {
        const data = await res.json();
        alert(`❌ Error: ${data.error}`);
      }
    } catch (err) {
      alert("❌ Error de conexión");
    } finally {
      setUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!subjectName) return;
      try {
        const [resStudents, resStats] = await Promise.all([
          fetch('http://localhost:3000/api/admin/all-students'),
          fetch(`http://localhost:3000/api/admin/stats?subject=${encodeURIComponent(subjectName)}`)
        ]);
        const dataStudents = await resStudents.json();
        const dataStats = await resStats.json();
        const filtered = dataStudents.filter((s: any) => 
          s.studentCycle?.trim().toLowerCase() === subjectName.trim().toLowerCase()
        );
        setStudents(filtered);
        setStats(dataStats);
        fetchFiles();
        setLoading(false);
      } catch (err) {
        setLoading(false);
      }
    };
    fetchData();
  }, [subjectName]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-medium text-gray-500 italic">Sincronizando datos de {subjectName}...</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <header className="bg-white border-b p-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <button onClick={() => navigate('/profesor/asignaturas')} className="flex items-center gap-2 text-blue-600 font-bold hover:bg-blue-50 px-3 py-2 rounded-xl transition-all">
            <ArrowLeft size={20} /> {subjectName}
          </button>
          <button onClick={() => { sessionStorage.clear(); navigate('/'); }} className="flex items-center gap-2 text-gray-400 hover:text-red-600 font-medium transition-colors">
            <LogOut size={20} /> Cerrar sesión
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-blue-600 rounded-3xl p-8 mb-8 text-white flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl shadow-blue-100">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 p-4 rounded-2xl shadow-inner"><FileText size={40} /></div>
            <div>
              <h2 className="text-2xl font-bold">Gestión de Apuntes</h2>
              <p className="text-blue-100 opacity-90">Entrena a la IA subiendo los PDFs oficiales de la asignatura.</p>
            </div>
          </div>
          <label className={`bg-white text-blue-600 px-8 py-4 rounded-2xl cursor-pointer hover:bg-blue-50 transition-all font-bold shadow-lg flex items-center gap-2 ${uploading ? 'opacity-50' : ''}`}>
            <Upload size={20} /> {uploading ? "Subiendo..." : "Añadir Documento"}
            <input type="file" className="hidden" accept=".pdf" onChange={handleFileUpload} disabled={uploading} />
          </label>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-gray-800"><BarChart3 className="text-blue-600" /> Distribución de Dudas</h2>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} />
                    <Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                    <Bar dataKey="valor" radius={[6, 6, 0, 0]} barSize={50}>
                      {stats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-gray-100">
              <div className="px-6 py-5 border-b border-gray-50 flex justify-between items-center bg-white">
                <h3 className="font-bold text-gray-800 flex items-center gap-2"><Users className="text-blue-600" size={20} /> Alumnos Activos</h3>
                <span className="text-xs font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{students.length} Total</span>
              </div>
              <table className="w-full text-left">
                <tbody className="divide-y divide-gray-100 bg-white">
                  {students.map((s) => (
                    <tr key={s._id} className="hover:bg-blue-50/30 transition-colors group">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">{s.studentName[0]}</div>
                          <div>
                            <p className="font-bold text-gray-900">{s.studentName}</p>
                            <p className="text-xs text-gray-400">{s.messages.length} dudas resueltas</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button onClick={() => navigate(`/profesor/alumno/${s.sessionId}`)} className="text-blue-600 font-bold hover:underline flex items-center gap-1 ml-auto">Historial <ChevronRight size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
                <div className="p-6 border-b border-gray-50 flex items-center gap-2">
                    <BookOpen className="text-blue-600" size={20} />
                    <h3 className="font-bold text-gray-800 uppercase text-sm tracking-widest">Contenido IA</h3>
                </div>
                <div className="max-h-[600px] overflow-y-auto">
                    {files.length === 0 ? (
                        <div className="p-10 text-center">
                            <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                            <p className="text-gray-400 text-sm italic">No hay archivos aún</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-50">
                            {files.map((file) => (
                                <div key={file.key} className="p-4 hover:bg-gray-50 transition-colors flex justify-between items-center group">
                                    <div className="flex flex-col min-w-0 pr-4">
                                        <span className="text-sm font-bold text-gray-700 truncate">{file.name}</span>
                                        <span className="text-[10px] text-gray-400 uppercase font-medium">{file.size}</span>
                                    </div>
                                    <button 
                                        onClick={() => { setFileToDelete(file.key); setIsModalOpen(true); }}
                                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE CONFIRMACIÓN */}
      <ConfirmModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="¿Eliminar archivo?"
        message="Esta acción es irreversible. La IA dejará de usar este documento para resolver dudas."
      />

      {/* NOTIFICACIÓN TOAST */}
      <Toast 
        isOpen={toast.show} 
        message={toast.message} 
        onClose={() => setToast({ ...toast, show: false })} 
      />
    </div>
  );
}