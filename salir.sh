#!/bin/zsh

echo "=== 🧹 Limpiando y Compilando el Proyecto ==="
npm run clean && npm run build

if [ $? -eq 0 ]; then
    clear
    echo "================================================================="
    echo "📻  ENTORNO DE MONITOREO JS8CALL - TELEGRAM READY"
    echo "================================================================="
    echo "📌  Process ID (PID) de esta terminal: $$"
    echo "🛑  Para apagar el notificador, presioná: Ctrl + C"
    echo "-----------------------------------------------------------------"
    echo "💡  Iniciar en diferentes terminales:"
    echo ""
    echo "    CLI command:"
    echo "    1-  ./rtl-escucha-jm"
    echo "    2-  JS8Call"
    echo "    3-  pavucontrol"
    echo "    Ajustar Ganancia, ppm y freq del SDR en scritp ./rtl-escucha-sh"
    echo ""
    echo "=================================================================\n"
    
    # Arranca el servidor UDP en primer plano para ver los logs y horas de Temporal en vivo
    npm start
else
    echo "\n❌ Error: La compilación falló. Revisá el código antes de continuar."
    exit 1
fi