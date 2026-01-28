import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from 'bcrypt';
import pdf from 'pdf-parse-fork'; 
import multer from 'multer';

// AWS SDK v3 Imports
import { BedrockAgentRuntimeClient, InvokeAgentCommand } from "@aws-sdk/client-bedrock-agent-runtime";
import { NodeHttpHandler } from "@smithy/node-http-handler";
import { S3Client, PutObjectCommand, ListObjectsV2Command, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
// Importación de modelos
import { Chat } from "./models/Chat.js";
import { User } from "./models/User.js";
import { Subject } from "./models/Subject.js";
// 1. INICIALIZACIÓN DE LA APP
const app = express();
app.use(cors());
app.use(express.json());

// --- 2. CONFIGURACIÓN DE CLIENTES AWS ---


const normalizar = (texto) => {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Elimina acentos
    .toUpperCase()
    .replace(/\s+/g, '_'); // Espacios por guiones bajos
};
// Cliente S3
const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN, // <--- AÑADE ESTO
  },
});

// Cliente Bedrock Agent corregido
const client = new BedrockAgentRuntimeClient({
  region: process.env.AWS_REGION || "us-east-1",
  requestHandler: new NodeHttpHandler({
    connectionTimeout: 60000, 
    requestTimeout: 60000,    
  }),
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN, // <--- AÑADE ESTO TAMBIÉN
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET;

// --- 3. CONFIGURACIÓN DE MULTER (MODO MEMORIA PARA S3) ---
const storage = multer.memoryStorage();
const upload = multer({ storage });
async function extraerBibliotecaPorAsignatura(asignatura) {
  try {
    console.log(`\n🔍 Iniciando búsqueda para: "${asignatura}"`);
    
    const listParams = { Bucket: BUCKET_NAME };
    const data = await s3Client.send(new ListObjectsV2Command(listParams));

    if (!data.Contents || data.Contents.length === 0) {
      console.log("⚠️ El Bucket de S3 está vacío.");
      return "";
    }

    // 1. Normalización controlada
    // Convertimos "Bases de datos" -> "BASES_DE_DATOS_"
    const prefijoEsperado = asignatura.toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, '_') + "_";

    console.log(`🎯 Prefijo objetivo: "${prefijoEsperado}"`);

    let textoConsolidado = "";

    for (const item of data.Contents) {
      const fileKey = item.Key.toUpperCase(); // Comparamos en mayúsculas para evitar fallos
      
      // 2. Filtro flexible: verificamos si empieza por el prefijo O si contiene el nombre de la asignatura
      if (fileKey.startsWith(prefijoEsperado) && item.Key.toLowerCase().endsWith('.pdf')) {
        
        console.log(`✅ ¡COINCIDENCIA ENCONTRADA!: ${item.Key}`);
        
        try {
          const getParams = { Bucket: BUCKET_NAME, Key: item.Key };
          const response = await s3Client.send(new GetObjectCommand(getParams));
          
          const streamToBuffer = (stream) =>
            new Promise((resolve, reject) => {
              const chunks = [];
              stream.on("data", (chunk) => chunks.push(chunk));
              stream.on("error", reject);
              stream.on("end", () => resolve(Buffer.concat(chunks)));
            });

          const buffer = await streamToBuffer(response.Body);
          const pdfData = await pdf(buffer);
          
          // Añadimos una marca clara para la IA
          textoConsolidado += `\n--- CONTENIDO DEL PROFESOR (ASIGNATURA: ${asignatura}) ---\n`;
          textoConsolidado += pdfData.text;
          textoConsolidado += `\n--- FIN DEL DOCUMENTO ---\n`;
          
        } catch (err) {
          console.error(`❌ Error procesando el PDF ${item.Key}:`, err);
        }
      } else {
        // Log opcional para depuración (puedes comentarlo después)
        // console.log(`   ⏭️ Saltando: ${item.Key} (no coincide con ${prefijoEsperado})`);
      }
    }

    if (!textoConsolidado) {
      console.log(`❌ No se encontraron apuntes para "${asignatura}" en S3.`);
    }

    return textoConsolidado;
  } catch (error) {
    console.error("❌ Error crítico en S3:", error);
    return "";
  }
}
// --- 5. RUTAS DE ADMINISTRACIÓN ---
// --- RUTA PARA ELIMINAR ARCHIVOS DE S3 ---
app.delete("/api/admin/files/:key", async (req, res) => {
  try {
    const { key } = req.params;

    console.log(`🗑️ Solicitando eliminar archivo de S3: ${key}`);

    const deleteParams = {
      Bucket: BUCKET_NAME,
      Key: key, // El nombre exacto del archivo en S3
    };

    await s3Client.send(new DeleteObjectCommand(deleteParams));

    console.log(`✅ Archivo eliminado correctamente: ${key}`);
    res.json({ message: "Archivo eliminado con éxito" });
  } catch (error) {
    console.error("❌ ERROR AL ELIMINAR DE S3:", error);
    res.status(500).json({ 
      error: "No se pudo eliminar el archivo", 
      detalle: error.message 
    });
  }
});
app.get("/api/admin/files/:subject", async (req, res) => {
  try {
    const { subject } = req.params;
    const prefijo = normalizar(subject) + "_";

    const listParams = { Bucket: BUCKET_NAME };
    const data = await s3Client.send(new ListObjectsV2Command(listParams));

    if (!data.Contents) return res.json([]);

    // Filtramos los archivos que pertenecen a esta asignatura por el prefijo
    const files = data.Contents
      .filter(item => item.Key.toUpperCase().startsWith(prefijo))
      .map(item => ({
        key: item.Key,
        name: item.Key.split('_').slice(2).join('_'), // Extrae el nombre después del prefijo y timestamp
        size: (item.Size / 1024).toFixed(2) + " KB",
        lastModified: item.LastModified
      }));

    res.json(files);
  } catch (error) {
    console.error("Error al listar archivos:", error);
    res.status(500).json({ error: "Error al listar archivos" });
  }
});
app.get("/api/alumno/progreso", async (req, res) => {
  const { email, subject } = req.query;

  try {
    const chats = await Chat.find({ userEmail: email, studentCycle: subject });

    if (!chats || chats.length === 0) {
      return res.json({ porcentaje: 0, temasVistos: [], subject });
    }

    // Definimos los contadores de intensidad por tema
    let conteoTemas = {
      teoria: 0,
      practica: 0,
      errores: 0,
      implementacion: 0,
      refuerzo: 0
    };

    chats.forEach(chat => {
      chat.messages.forEach(msg => {
        const contenido = msg.content.toLowerCase();
        
        // Sumamos puntos de intensidad (max 4 por categoría para llegar al 20% cada una)
        if ((contenido.includes("qué es") || contenido.includes("explica")) && conteoTemas.teoria < 4) 
          conteoTemas.teoria++;
        
        if ((contenido.includes("ejemplo") || contenido.includes("ejercicio")) && conteoTemas.practica < 4) 
          conteoTemas.practica++;
        
        if ((contenido.includes("error") || contenido.includes("falla")) && conteoTemas.errores < 4) 
          conteoTemas.errores++;
        
        if ((contenido.includes("proyecto") || contenido.includes("real")) && conteoTemas.implementacion < 4) 
          conteoTemas.implementacion++;

        if ((contenido.includes("duda") || contenido.includes("resumen")) && conteoTemas.refuerzo < 4) 
          conteoTemas.refuerzo++;
      });
    });

    // Calculamos el porcentaje: cada punto vale 5%
    // Total puntos posibles: 20 (4 por cada uno de los 5 temas) -> 20 * 5 = 100%
    const totalPuntos = Object.values(conteoTemas).reduce((a, b) => a + b, 0);
    const porcentaje = totalPuntos * 5;

    // Solo mostramos como "analizados" los temas que tengan al menos 1 punto
    const temasVistos = [];
    if (conteoTemas.teoria > 0) temasVistos.push("Teoría y Conceptos");
    if (conteoTemas.practica > 0) temasVistos.push("Casos Prácticos");
    if (conteoTemas.errores > 0) temasVistos.push("Resolución de Errores");
    if (conteoTemas.implementacion > 0) temasVistos.push("Implementación Real");
    if (conteoTemas.refuerzo > 0) temasVistos.push("Refuerzo de Conocimiento");

    res.json({ 
      porcentaje, 
      temasVistos,
      subject
    });
  } catch (error) {
    res.status(500).json({ error: "Error en el cálculo pedagógico" });
  }
});
// --- PAGINA DONDE PROFESOR CREA ASIGNATURA:
app.get("/api/teacher/pending-requests/:teacherId", async (req, res) => {
  try {
    const { teacherId } = req.params;

    // 1. Buscamos las asignaturas del profesor
    const teacherSubjects = await Subject.find({ teacher: teacherId });
    const subjectIds = teacherSubjects.map(s => s._id);

    // 2. Buscamos usuarios que tengan esa asignatura 'pending'
    const pendingStudents = await User.find({
      "subjects": {
        $elemMatch: {
          subjectId: { $in: subjectIds },
          status: 'pending'
        }
      }
    }).populate('subjects.subjectId');

    // 3. FILTRO CRÍTICO: Eliminamos del array del frontend cualquier asignatura que devuelva null
    // Esto evita el error "Cannot read properties of null (reading 'name')"
    const cleanedStudents = pendingStudents.map(student => {
      const studentObj = student.toObject();
      studentObj.subjects = studentObj.subjects.filter(s => s.subjectId !== null);
      return studentObj;
    });

    res.json({ students: cleanedStudents, subjects: teacherSubjects });
  } catch (error) {
    console.error("Error en pending-requests:", error);
    res.status(500).json({ error: "Error al obtener solicitudes" });
  }
});



// --- ALUMNO: UNIRSE ASIGNATURA ---
app.get("/api/student/subjects/:studentId", async (req, res) => {
  try {
    const student = await User.findById(req.params.studentId).populate('subjects.subjectId');
    if (!student) return res.status(404).json({ error: "Alumno no encontrado" });
    res.json({ subjects: student.subjects });
  } catch (error) {
    res.status(500).json({ error: "Error al obtener estado" });
  }
});

app.get("/api/student/dashboard-data/:studentId", async (req, res) => {
  try {
    // 1. Buscamos al estudiante y populamos las asignaturas
    const student = await User.findById(req.params.studentId).populate('subjects.subjectId');
    
    if (!student) return res.status(404).json({ error: "Alumno no encontrado" });

    // 2. FILTRO DE SEGURIDAD: 
    // Si una asignatura fue borrada, subjectId será null. 
    // Debemos filtrarlos para que el map() no falle al intentar leer .name
    const validSubjects = student.subjects
      .filter(s => s.subjectId !== null) 
      .map(s => ({
        id: s.subjectId._id,
        name: s.subjectId.name,
        status: s.status,
        code: s.subjectId.code
      }));

    res.json({ subjects: validSubjects });
  } catch (error) {
    console.error("❌ ERROR EN DASHBOARD-DATA:", error);
    res.status(500).json({ error: "Error interno al obtener datos del dashboard" });
  }
});

// --- PROFESOR: CREAR ASIGNATURA ---
app.post("/api/subjects/create", async (req, res) => {
  const { name, teacherId } = req.body;
  // Generar código aleatorio de 6 caracteres
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  try {
    const newSubject = new Subject({ name, code, teacher: teacherId });
    await newSubject.save();
    res.json(newSubject);
  } catch (error) {
    res.status(500).json({ error: "Error al crear asignatura" });
  }
});

// --- ALUMNO: UNIRSE CON CÓDIGO ---
app.post("/api/subjects/join", async (req, res) => {
  const { studentId, code } = req.body;
  
  try {
    const subject = await Subject.findOne({ code });
    if (!subject) return res.status(404).json({ error: "Código no encontrado" });

    // 1. Buscamos si el alumno ya tiene esta asignatura asignada
    const user = await User.findOne({ _id: studentId, "subjects.subjectId": subject._id });

    if (user) {
      // 2. Si ya existe, comprobamos si ya está aceptado
      const existingSubject = user.subjects.find(s => s.subjectId.toString() === subject._id.toString());
      
      if (existingSubject.status === 'accepted') {
        return res.status(400).json({ error: "Ya estás admitido en esta asignatura" });
      }

      // 3. Si estaba rejected o pending, lo reseteamos a pending para que el profe lo vea de nuevo
      await User.updateOne(
        { _id: studentId, "subjects.subjectId": subject._id },
        { $set: { "subjects.$.status": 'pending' } }
      );
    } else {
      // 4. Si es la primera vez que se une, lo añadimos al array
      await User.findByIdAndUpdate(studentId, {
        $push: { subjects: { subjectId: subject._id, status: 'pending' } }
      });
    }

    res.json({ message: "Solicitud enviada o actualizada correctamente" });
  } catch (error) {
    res.status(500).json({ error: "Error al procesar la unión" });
  }
});

// --- PROFESOR: ACEPTAR ALUMNO ---
app.post("/api/subjects/accept", async (req, res) => {
  const { studentId, subjectId } = req.body;
  
  try {
    const result = await User.updateOne(
      { 
        _id: studentId, 
        "subjects.subjectId": subjectId // Busca al usuario que tenga esta asignatura en su array
      },
      { 
        $set: { "subjects.$.status": 'accepted' } // El símbolo '$' identifica el índice exacto encontrado arriba
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "No se encontró la solicitud para este alumno" });
    }

    res.json({ message: "Alumno aceptado correctamente" });
  } catch (error) {
    console.error("Error al aceptar alumno:", error);
    res.status(500).json({ error: "Error interno al procesar la aceptación" });
  }
});

// --- RUTA RECHAZAR ---
app.post("/api/subjects/reject", async (req, res) => {
  const { studentId, subjectId } = req.body;
  try {
    const result = await User.updateOne(
      { 
        _id: studentId, 
        "subjects.subjectId": subjectId 
      },
      { 
        $set: { "subjects.$.status": 'rejected' } 
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "No se encontró la solicitud para este alumno" });
    }

    res.json({ message: "Solicitud rechazada correctamente" });
  } catch (error) {
    console.error("Error al rechazar alumno:", error);
    res.status(500).json({ error: "Error al rechazar" });
  }
});

app.post("/api/register", async (req, res) => {
  try {
    const { email, password, role, name, cycle } = req.body;
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const newUser = new User({ 
      email: email.toLowerCase().trim(), 
      password: hashedPassword, 
      role, 
      name, 
      cycle 
    });
    
    await newUser.save();
    res.status(201).json({ message: "Usuario creado correctamente" });
  } catch (error) {
    res.status(400).json({ error: "Error en el registro o email ya existente" });
  }
});

// SUBIDA A S3 CON PREFIJO DE ASIGNATURA
app.post("/api/admin/upload-pdf", upload.single('file'), async (req, res) => {
  console.log("BODY RECIBIDO:", req.body);
  try {
    const { subject } = req.body; // Recibimos la asignatura (ej: "Programacion")

    if (!req.file) {
      return res.status(400).json({ error: "No se recibió ningún archivo" });
    }

    if (!subject || subject === 'undefined') {
      return res.status(400).json({ error: "No se especificó la asignatura para el archivo" });
    }

    console.log(`📂 Procesando archivo para la asignatura: ${subject}`);

    // 1. Creamos el prefijo: "Programacion" -> "PROGRAMACION_"
    const prefijo = normalizar(subject) + "_";
    // 2. Limpiar nombre original
    const originalNameUtf8 = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const nombreBase = originalNameUtf8.replace(/\s+/g, '_');

    // 3. Nombre final: ASIGNATURA_TIMESTAMP_NOMBRE.pdf
    const nombreFinal = `${prefijo}${Date.now()}_${originalNameUtf8.replace(/\s+/g, '_')}`;

    const uploadParams = {
      Bucket: BUCKET_NAME,
      Key: nombreFinal,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    };

    console.log(`🚀 Subiendo a S3 con Key: ${nombreFinal}`);
    await s3Client.send(new PutObjectCommand(uploadParams));
    
    console.log(`✅ Subida exitosa: ${nombreFinal}`);
    res.json({ 
      message: "Archivo subido y etiquetado correctamente", 
      fileName: nombreFinal,
      subjectAssigned: subject 
    });

  } catch (error) {
    console.error("❌ ERROR DETALLADO DE AWS S3:", error);
    res.status(500).json({ error: "Fallo al subir a S3", detalle: error.message });
  }
});

app.get("/api/admin/stats", async (req, res) => {
  try {
    const { subject } = req.query;
    // Buscamos chats que coincidan con la asignatura seleccionada
    const chats = await Chat.find({ studentCycle: subject });
    
    const stats = { "Conceptos": 0, "Ejemplos": 0, "Errores": 0, "Práctica": 0 };

    chats.forEach(chat => {
      chat.messages.forEach(msg => {
        const text = msg.content.toLowerCase();
        if (text.includes("qué es") || text.includes("explica")) stats["Conceptos"]++;
        if (text.includes("ejemplo")) stats["Ejemplos"]++;
        if (text.includes("error") || text.includes("no funciona")) stats["Errores"]++;
        if (text.includes("ejercicio") || text.includes("practicar")) stats["Práctica"]++;
      });
    });

    res.json(Object.keys(stats).map(name => ({ name, valor: stats[name] })));
  } catch (error) {
    res.status(500).json({ error: "Error en stats" });
  }
});
// Ruta para obtener el historial de chats del alumno
app.get('/api/alumno/historial', async (req, res) => {
  const { email, subject } = req.query;

  try {
    // IMPORTANTE: Buscamos por 'userEmail' y 'studentCycle' 
    // que son los campos que pusimos en el $set del /api/chat
    const historial = await Chat.find({ 
      userEmail: email, 
      studentCycle: subject 
    }).sort({ updatedAt: -1 });

    res.json(historial);
  } catch (error) {
    console.error("Error al obtener historial:", error);
    res.status(500).json({ error: 'Error al obtener el historial' });
  }
});
app.get("/api/admin/all-students", async (req, res) => {
  try {
    const chats = await Chat.find().sort({ updatedAt: -1 });
    res.json(chats);
  } catch (error) {
    res.status(500).json({ error: "Error obteniendo alumnos" });
  }
});

// --- 6. RUTAS DE AUTENTICACIÓN ---

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) return res.status(401).json({ error: "Usuario no encontrado" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Contraseña incorrecta" });

    // ENVIAMOS EL _id PARA QUE EL FRONTEND PUEDA USARLO
    res.json({ 
      id: user._id, // <--- IMPORTANTE
      name: user.name, 
      role: user.role, 
      cycle: user.cycle, 
      email: user.email 
    });
  } catch (error) {
    res.status(500).json({ error: "Error en el login" });
  }
});

// --- 7. RUTA DE CHAT IA ---
app.post("/api/chat", async (req, res) => {
  const { message, sessionId, studentInfo } = req.body;
  
  try {
    // 1. Limpieza de SessionId (Importante para compatibilidad con AWS Bedrock)
    const cleanSessionId = sessionId.replace(/[^0-9a-zA-Z._:-]/g, "-");

    // 2. OBTENCIÓN DE DATOS (Ahora vienen directos del body)
    // Usamos el email que envía el frontend en studentInfo
    const userEmail = studentInfo?.email || "anonimo";
    const asignaturaActual = studentInfo?.cycle || "General";
    const nombreAlumno = studentInfo?.name || "Alumno";

    // 3. Filtrado de biblioteca por asignatura
    const bibliotecaFiltrada = await extraerBibliotecaPorAsignatura(asignaturaActual);

    // 4. Construcción del Prompt con Contexto
    let promptFinal = message;
    if (bibliotecaFiltrada) {
      promptFinal = `
        CONTEXTO DE LA ASIGNATURA (${asignaturaActual}):
        ${bibliotecaFiltrada.substring(0, 20000)}
        
        PREGUNTA DEL ALUMNO: ${message}
      `;
    }

    // 5. Invocación a AWS Bedrock
    const command = new InvokeAgentCommand({
      agentId: process.env.BEDROCK_AGENT_ID,
      agentAliasId: process.env.BEDROCK_ALIAS_ID,
      sessionId: cleanSessionId,
      inputText: promptFinal,
    });

    const response = await client.send(command);
    
    let output = "";
    if (response.completion) {
      for await (const event of response.completion) {
        if (event.chunk?.bytes) {
          output += new TextDecoder().decode(event.chunk.bytes);
        }
      }
    }
    const finalOutput = output || "Lo siento, no he podido procesar una respuesta.";

    // 6. GUARDADO EN MONGODB
    // Al usar cleanSessionId (UUID), cada conversación nueva será un documento distinto
    await Chat.findOneAndUpdate(
      { sessionId: cleanSessionId }, // Si el ID no existe, crea un chat nuevo. Si existe, añade mensajes.
      { 
        $set: { 
          userEmail: userEmail,
          studentName: nombreAlumno, 
          studentCycle: asignaturaActual,
          updatedAt: new Date()
        },
        $push: { 
          messages: { 
            $each: [
              { type: 'student', content: message, timestamp: new Date() }, 
              { type: 'ai', content: finalOutput, timestamp: new Date() }
            ] 
          }
        }
      },
      { upsert: true, new: true }
    );

    res.json({ text: finalOutput });

  } catch (error) {
    console.error("❌ ERROR EN RUTA CHAT:", error);
    res.status(500).json({ text: "Error en el motor de IA." });
  }
});

// --- 8. CONEXIÓN Y ARRANQUE ---

async function crearUsuarioMaestro() {
  try {
    const emailProfe = "profe@gmail.com";
    const exists = await User.findOne({ email: emailProfe });
    if (!exists) {
      const hashedPassword = await bcrypt.hash("123", 10);
      await User.create({
        email: emailProfe, password: hashedPassword, role: "teacher",
        name: "Profesor de Prueba", cycle: "Informática"
      });
      console.log("👤 Usuario maestro 'profe@gmail.com' creado.");
    }
  } catch (error) { console.error("Error usuario maestro:", error); }
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Conectado a MongoDB Atlas");
    crearUsuarioMaestro();
  })
  .catch(err => console.error("❌ Error de conexión MongoDB:", err));

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor TutorIA en puerto ${PORT}`);
});