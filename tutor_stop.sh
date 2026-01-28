#!/bin/bash
echo "Stopping TutorIA..."
cd "$(dirname "$0")"
docker-compose down
echo "🛑 Sistema detenido."