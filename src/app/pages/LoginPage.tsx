import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, Mail, Lock, LogIn } from 'lucide-react';
import { motion } from 'framer-motion';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // 1. GUARDIÁN DE SESIÓN: Ahora apunta a /profesor/asignaturas
  useEffect(() => {
    const role = localStorage.getItem('userRole');
    if (role) {
      if (role === 'teacher') {
        navigate('/profesor/asignaturas'); // 👈 Cambio clave
      } else if (role === 'student') {
        navigate('/alumno/chat');
      }
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        sessionStorage.setItem('userId', data.id);
        sessionStorage.setItem('userRole', data.role);
        sessionStorage.setItem('userName', data.name);
        sessionStorage.setItem('userCycle', data.cycle || 'General');
        sessionStorage.setItem('userEmail', data.email);
        
        // 2. REDIRECCIÓN TRAS EL LOGIN: También a asignaturas
        if (data.role === 'teacher') {
          navigate('/profesor/asignaturas'); // 👈 Cambio clave
        } else {
          navigate('/alumno/dashboard');
        }
      } else {
        alert(data.error || "Credenciales incorrectas");
      }
    } catch (error) {
      console.error("Error en login:", error);
      alert("Error al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center px-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-600 rounded-2xl rotate-3 mb-4 shadow-lg">
              <GraduationCap className="w-10 h-10 text-white -rotate-3" />
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Bienvenido</h1>
            <p className="text-gray-500 mt-2 font-medium">Accede a tu portal TutorIA</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email corporativo</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="nombre@ejemplo.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-200 flex items-center justify-center gap-2 transition-all transform hover:translate-y-[-2px]"
            >
              {loading ? "Cargando..." : (
                <>
                  <LogIn className="w-5 h-5" />
                  Iniciar Sesión
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-sm">
             <Link to="/registro" className="text-blue-600 font-bold hover:underline">
                ¿No tienes cuenta? Regístrate
              </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}