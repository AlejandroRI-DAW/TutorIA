import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export function StudentDetailPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [chatData, setChatData] = useState<any>(null);

  useEffect(() => {
    // Buscamos los datos de este alumno específico
    fetch(`http://localhost:3000/api/admin/all-students`)
      .then(res => res.json())
      .then(data => {
        const studentChat = data.find((c: any) => c.sessionId === sessionId);
        setChatData(studentChat);
      });
  }, [sessionId]);

  if (!chatData) return <div className="p-10 text-center">Cargando conversación...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al panel
        </button>

        <header className="bg-white p-6 rounded-xl shadow-sm mb-6 border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">{chatData.studentName}</h1>
          <p className="text-gray-500">{chatData.studentCycle} • Sesión: {chatData.sessionId}</p>
        </header>

        <div className="space-y-6">
          {chatData.messages.map((msg: any, index: number) => (
            <div key={index} className={`flex gap-4 ${msg.role === 'student' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'student' ? 'bg-blue-600' : 'bg-gray-700'
              }`}>
                {msg.role === 'student' ? <User className="w-5 h-5 text-white" /> : <Bot className="w-5 h-5 text-white" />}
              </div>
              <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                msg.role === 'student' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-900'
              }`}>
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}