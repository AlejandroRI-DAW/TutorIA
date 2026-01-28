import mongoose from 'mongoose';

const ChatSchema = new mongoose.Schema({
  sessionId: { type: String, required: true }, 
  userEmail: { type: String, required: true }, // <--- AÑADIDO: Vital para el historial
  studentName: { type: String, default: "Alejandro" },
  studentCycle: { type: String, default: "Informática" },
  messages: [
    {
      // Cambiamos 'role' por 'type' para que coincida con tu Frontend
      type: { type: String, enum: ['student', 'ai'] }, 
      content: String,
      category: { 
        type: String, 
        enum: ['Conceptos', 'Ejemplos', 'Errores', 'Práctica', null], 
        default: null 
      },
      timestamp: { type: Date, default: Date.now }
    }
  ],
  analysis: {
    sentiment: { type: String, default: "neutral" }, 
    status: { type: String, default: "progresando" },
    mainDifficulty: { type: String, default: "" }
  }
}, { timestamps: true });

export const Chat = mongoose.model('Chat', ChatSchema);