# Imagen base de Node
FROM node:18-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias (solo producción para pesar menos)
RUN npm install --omit=dev

# Copiar el resto del código del backend
COPY . .

# Exponer el puerto del servidor
EXPOSE 3000

# Comando para arrancar
CMD ["node", "index.js"]