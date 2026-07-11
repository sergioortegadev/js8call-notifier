#!/bin/bash

# =============================================================================
#    📻 ESTACIÓN DE RECEPCIÓN ULTRA-LIVIANA (CLI)
# =============================================================================
#      Frecuencia: 462.675 MHz (NFM - Handy Baofeng)
#      Modulación: Narrow FM (2.7 kHz Audio)
#      Corrección: 81 PPM | Ganancia: 38 dB
#
# =============================================================================

# Positional parameters (all optional): GANANCIA FRECUENCIA PPM
# Usage: ./rtl-escucha-fm.sh "40" "462.675M" "80"
GANANCIA="${1:-40}"
FRECUENCIA="${2:-462.675M}"
PPM="${3:-80}" # <- Ajustar desviación: + tira la freq para abajo, - sube la freq.
AUDIO_BW="2.7k"

echo "==================================================================="
echo "📡 Iniciando receptor RTL-SDR en segundo plano..."
echo
echo "🕩 Ganancia ajustada en: $GANANCIA"
echo "🔧 PPM ajustado en: $PPM"
echo "📻 Sintonizando en: $FRECUENCIA en modo Narrow FM"
echo "📌 Desvío de audio limitado a: $AUDIO_BW"
echo
echo "🛑 Para detener la escucha, presioná: Ctrl + C"
echo "==================================================================="
echo "💡 Recordá que el audio se enviará al dispositivo por defecto."
echo "   Asegurate en pavucontrol de rutear la salida de 'play' hacia"
echo "   la entrada virtual de JS8Call."
echo "===================================================================\n"

# Ejecución del pipeline
rtl_fm -M fmn -f "$FRECUENCIA" -s 250k -r 48k -p "$PPM" -g "$GANANCIA" -E dc -E offset | \
play -r 48k -t raw -e signed-integer -b 16 -c 1 -V1 - \
highpass 1450 lowpass 1600 gain -l 18


#  Uso por CLI con parametros:
#    ./rtl-escucha-fm.sh "40" "138.500M" "80"
#    ./rtl-escucha-fm.sh "45"  <- solo GAN (otros valores por defecto)
#    ./rtl-escucha-fm.sh "" "462.700M" <- saltear GAN usando cadena vacía, cambiar FRECUENCIA. Incluir al final la M para MHz.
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
