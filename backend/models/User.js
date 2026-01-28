import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'teacher'], required: true },
  name: { type: String, required: true },
  // Un profesor puede tener muchas asignaturas creadas
  // Un alumno puede estar en varias asignaturas con diferentes estados
  subjects: [{
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    status: { 
      type: String, 
      enum: ['pending', 'accepted', 'rejected'], 
      default: 'pending' 
    }
  }],
  cycle: { type: String, default: "" } // Podemos mantenerlo como info extra
}, { timestamps: true });

export const User = mongoose.model('User', UserSchema);