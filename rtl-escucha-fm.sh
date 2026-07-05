#!/bin/bash

# =============================================================================
#    📻 ESTACIÓN DE RECEPCIÓN ULTRA-LIVIANA (CLI)
# =============================================================================
#      Frecuencia: 462.675 MHz (NFM - Handy Baofeng)
#      Modulación: Narrow FM (2.7 kHz Audio)
#      Corrección: 81 PPM | Ganancia: 38 dB
#
# =============================================================================

FRECUENCIA="462.675M" #  <- Sintonizar aquí
PPM="81" # <- Ajustar desviación: + tira la freq para abajo, - sube la freq.
GANANCIA="38"
AUDIO_BW="2.7k"

echo "==================================================================="
echo "📡 Iniciando receptor RTL-SDR en segundo plano..."
echo
echo "📻 Sintonizando: $FRECUENCIA en modo Narrow FM"
echo
echo "📌 Desvío de audio limitado a: $AUDIO_BW"
echo "🛑 Para detener la escucha, presioná: Ctrl + C"
echo "==================================================================="
echo "💡 Recordá que el audio se enviará al dispositivo por defecto."
echo "   Asegurate en pavucontrol de rutear la salida de 'play' hacia"
echo "   la entrada virtual de JS8Call."
echo "===================================================================\n"

# Ejecución del pipeline corregido
rtl_fm -M fmn -f "$FRECUENCIA" -s 250k -r 12k -p "$PPM" -g "$GANANCIA" | \
play -r 12k -t raw -e signed-integer -b 16 -c 1 -V1 - bandpass 1650 2700 rate 48k


# 
#      Si da error del dongle por usarlo en ubuntu como DTV ejecutar esto
#      con el dongle enchufado, luego desdenchufar unos segundos y volver a
#      enchufar:
#      echo "blacklist dvb_usb_rtl28xxu" | sudo tee /etc/modprobe.d/blacklist-rtl.conf
#      sudo rmmod dvb_usb_rtl28xxu 2>/dev/null
# 
#      REQUIERE 
#         node +26
#         npm
#         rtl-sdr
#         SoX: sudo apt update && sudo apt install sox libsox-fmt-all -y
#         libsox-fmt-all
#         pavucontrol
#         JS8Call
#
#      Si tenemos node instalado con este comando funciona:
#            sudo apt update && sudo apt install rtl-sdr sox libsox-fmt-all pavucontrol js8call -y
