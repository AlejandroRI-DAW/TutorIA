#!/bin/bash

echo "🚀 Iniciando TutorIA en Docker..."

# Navegar a la carpeta del proyecto (ajusta la ruta si es necesario)
cd "$(dirname "$0")"

# Levantar los contenedores en segundo plano
docker-compose up -d

echo "✅ Contenedores levantados correctamente."
echo "----------------------------------------"
echo "🌐 App: http://localhost:3000"
echo "📊 Logs activos (Presiona Ctrl+C para salir de los logs, la app seguirá corriendo):"
echo "----------------------------------------"

# Mostrar logs del backend para confirmar conexión
docker-compose logs -f app