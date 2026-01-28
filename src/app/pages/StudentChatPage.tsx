import { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, BookOpen, TrendingUp, LogOut, BarChart, ArrowLeft, PlusCircle } from 'lucide-react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';

interface Message {
  id: number;
  type: 'student' | 'ai';
  content: string;
  timestamp: Date;
}

export function StudentChatPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { subjectName } = useParams();
  
  const studentId = sessionStorage.getItem('userId');
  const userName = sessionStorage.getItem('userName') || 'Alumno';
  const userEmail = sessionStorage.getItem('userEmail') || 'anonimo';

  // --- LÓGICA DE ASIGNATURA ---
  const [selectedSubject] = useState(() => {
    const decodedSubject = subjectName ? decodeURIComponent(subjectName) : null;
    const finalSubject = decodedSubject || sessionStorage.getItem('currentSubject') || 'General';
    sessionStorage.setItem('currentSubject', finalSubject);
    return finalSubject;
  });

  // --- 1. ID DE SESIÓN ÚNICO (Estilo ChatGPT) ---
  const [currentChatId, setCurrentChatId] = useState<string>(() => {
    // Si venimos del historial, usamos el ID que ya existe
    if (location.state?.chatId) return location.state.chatId;
    // Si no, generamos uno nuevo para esta conversación
    return `chat-${userEmail}-${Date.now()}`;
  });

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [progreso, setProgreso] = useState(0); 
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- 2. CARGA DE MENSAJES ---
  useEffect(() => {
    if (location.state?.oldMessages) {
      setMessages(location.state.oldMessages);
    } else {
      // Mensaje de bienvenida inicial para nuevos chats
      setMessages([{
        id: Date.now(),
        type: 'ai',
        content: `¡Hola ${userName}! Soy tu tutor de IA. He abierto una **nueva sesión** para ayudarte con **${selectedSubject}**. ¿Qué quieres aprender ahora?`,
        timestamp: new Date(),
      }]);
    }
  }, [currentChatId, location.state]);

  useEffect(() => {
    if (!studentId || studentId === 'undefined') {
      navigate('/');
    }
  }, [studentId, navigate]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Carga de progreso
  useEffect(() => {
    const fetchProgreso = async () => {
      if (userEmail === 'anonimo' || !selectedSubject) return;
      try {
        const response = await fetch(`http://localhost:3000/api/alumno/progreso?email=${userEmail}&subject=${selectedSubject}`);
        if (response.ok) {
          const data = await response.json();
          setProgreso(data.porcentaje);
        }
      } catch (error) {
        console.error("Error cargando progreso:", error);
      }
    };
    fetchProgreso();
  }, [userEmail, selectedSubject, messages]);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/'); 
  };

  // Función para empezar un chat de cero (como el botón + de ChatGPT)
  const handleNewChat = () => {
    const newId = `chat-${userEmail}-${Date.now()}`;
    setCurrentChatId(newId);
    // Limpiamos el estado de navegación para que no recargue el viejo
    navigate(`/alumno/chat/${encodeURIComponent(selectedSubject)}`, { state: {} });
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const currentInput = inputValue;
    const newMessage: Message = {
      id: Date.now(),
      type: 'student',
      content: currentInput,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          // Enviamos el ID único de esta conversación
          sessionId: currentChatId, 
          studentInfo: {
            name: userName,
            cycle: selectedSubject,
            email: userEmail // Enviamos email para que el backend lo guarde bien
          }
        }),
      });

      if (!response.ok) throw new Error('Error en el servidor');
      const data = await response.json();

      setMessages((prev) => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: data.text,
        timestamp: new Date(),
      }]);
    } catch (error) {
      setMessages((prev) => [...prev, {
        id: Date.now() + 2,
        type: 'ai',
        content: "Lo siento, hubo un error al conectar con el servidor.",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Portal Alumno</h2>
            <p className="text-sm text-blue-600 font-medium mt-1">{userName}</p>
          </div>
          <button 
            onClick={() => navigate('/alumno/dashboard')}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
        </div>

        <div className="flex-1 p-6 space-y-4">
          {/* BOTÓN NUEVO CHAT (ESTILO CHATGPT) */}
          <button 
            onClick={handleNewChat}
            className="w-full flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md font-bold text-sm mb-4"
          >
            <PlusCircle className="w-5 h-5" />
            Nuevo Chat
          </button>

          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900 text-sm">Asignatura</h3>
            </div>
            <p className="text-sm text-gray-700 font-bold uppercase">{selectedSubject}</p>
          </div>

          <div className="bg-green-50 rounded-xl p-4 border border-green-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <h3 className="font-semibold text-gray-900 text-sm">Progreso</h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-white rounded-full h-2.5 overflow-hidden border border-green-200">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progreso}%` }}
                  transition={{ duration: 1 }}
                  className="bg-green-500 h-full"
                ></motion.div>
              </div>
              <span className="text-xs font-bold text-green-700">{progreso}%</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 space-y-3">
          <button 
            onClick={() => navigate('/alumno/progreso', { state: { subjectName: selectedSubject } })}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl transition-all text-sm font-medium"
          >
            <BarChart className="w-5 h-5 text-gray-500" />
            <span>Ver historial y progreso</span>
          </button>
          
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm font-bold border border-transparent hover:border-red-100">
            <LogOut className="w-5 h-5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-md rotate-3">
              <Bot className="w-6 h-6 text-white -rotate-3" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900 tracking-tight">Tutor Inteligente</h1>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <p className="text-[11px] font-bold text-green-600 uppercase tracking-widest">Chat Activo: {currentChatId.split('-').pop()}</p>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
          {messages.map((message, idx) => (
            <motion.div key={message.id || idx} className={`flex gap-4 ${message.type === 'student' ? 'justify-end' : ''}`}>
              {message.type === 'ai' && (
                <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-200 shadow-sm">
                  <Bot className="w-5 h-5 text-blue-600" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-5 py-3 shadow-sm ${
                  message.type === 'student' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                }`}
              >
                {message.type === 'ai' ? (
                  <div className="prose prose-sm max-w-none prose-blue">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-sm font-medium">{message.content}</p>
                )}
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-6 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto flex gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Escribe tu duda aquí..."
              className="flex-1 px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <button onClick={handleSend} disabled={isLoading || !inputValue.trim()} className="px-6 rounded-2xl bg-blue-600 text-white hover:bg-blue-700">
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}