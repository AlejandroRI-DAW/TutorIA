import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Bot, Calendar } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export function TeacherStudentDetailPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [chatData, setChatData] = useState<any>(null);

  useEffect(() => {
    fetch('http://localhost:3000/api/admin/all-students')
      .then(res => res.json())
      .then(data => {
        const studentChat = data.find((c: any) => c.sessionId === sessionId);
        setChatData(studentChat);
      })
      .catch(err => console.error("Error cargando detalle:", err));
  }, [sessionId]);

  if (!chatData) return <div className="p-10 text-center text-gray-500">Cargando historial...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* ✅ BOTÓN CORREGIDO: Ahora vuelve a la asignatura específica */}
        <button 
          onClick={() => navigate(`/profesor/panel/${encodeURIComponent(chatData.studentCycle)}`)} 
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-6 font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al panel de {chatData.studentCycle}
        </button>

        <header className="bg-white p-6 rounded-2xl shadow-sm mb-8 border border-gray-200 flex justify-between items-end">
          <div>
            <span className="text-blue-600 text-sm font-bold uppercase tracking-wider">Historial de Alumno</span>
            <h1 className="text-3xl font-bold text-gray-900 mt-1">{chatData.studentName}</h1>
            <p className="text-gray-500">{chatData.studentCycle}</p>
          </div>
          <div className="text-right text-sm text-gray-400 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Actualizado el {new Date(chatData.updatedAt).toLocaleDateString()}
          </div>
        </header>

        <div className="space-y-6">
          {chatData.messages.map((msg: any, index: number) => (
            <div key={index} className={`flex gap-4 ${msg.role === 'student' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                msg.role === 'student' ? 'bg-blue-600' : 'bg-gray-800'
              }`}>
                {msg.role === 'student' ? <User className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
              </div>
              
              <div className={`max-w-[80%] p-5 rounded-2xl shadow-sm ${
                msg.role === 'student' 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-white border border-gray-200 text-gray-900 rounded-tl-none'
              }`}>
                {/* Estilos mejorados para Markdown y código Python */}
                <div className={`prose prose-sm max-w-none ${msg.role === 'student' ? 'prose-invert' : 'prose-slate'}`}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
                <span className={`text-[10px] mt-2 block opacity-60 ${msg.role === 'student' ? 'text-right' : ''}`}>
                   {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}