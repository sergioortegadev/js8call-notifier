#!/bin/bash

# =====================================================
#     📻 ESTACIÓN DE RECEPCIÓN ULTRA-LIVIANA (CLI)
# =====================================================

# Parámetros con flags
GAINRF="30"
GAINA="15"
FREQ="462.675M"
PPM="80" # <- Ajustar desviación: + tira la freq para abajo, - sube la freq.
AUDIO_BW="2.7k"


show_help() {
cat << EOF
📻 RTL Escucha FM para JS8Call

Uso:
    ./rtl-escucha-fm.sh [opciones]

Opciones:

    --gainRF <dB>      Ganancia RF del RTL-SDR.
                       Default: 30

    --gainA <dB>       Ganancia de Audio, salida.
                       Default: 15

    --freq <MHz> (con letra de unidad , ej: 'M')
                       Ej: 138.500M
                       Default: 462.675M

    --ppm <valor>      Corrección PPM.
                       Default: 80

    -h, --help         Muestra esta ayuda.

Ejemplos:

    ./rtl-escucha-fm.sh
    ./rtl-escucha-fm.sh --freq 144.390M
    ./rtl-escucha-fm.sh --gainA 20
    ./rtl-escucha-fm.sh --gainRF 35 --freq 462.675M --ppm 81



Troubleshooting:

      REQUIERE 
         node +26 (recomendado con 'nvm' -> curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.5/install.sh | bash )
         npm
         rtl-sdr
         SoX: (sudo apt update && sudo apt install sox libsox-fmt-all -y)
         pavucontrol
         JS8Call

      Si tenemos node instalado con este comando instala/actualiza las aplicaciones necesarias:
         sudo apt update && sudo apt install rtl-sdr sox libsox-fmt-all pavucontrol js8call -y

      Si el dongle es detectado como un dispositivo de TV Digital (DVB-T), ejecutar lo siguiente con el dongle conectado. Luego desconectarlo unos segundos y volver a conectarlo:
      echo "blacklist dvb_usb_rtl28xxu" | sudo tee /etc/modprobe.d/blacklist-rtl.conf
      sudo rmmod dvb_usb_rtl28xxu 2>/dev/null
 
EOF
}

if [[ "$1" == "--help" || "$1" == "-h" ]]; then
    show_help
    exit 0
fi

while [[ $# -gt 0 ]]; do
    case "$1" in

        --gainRF)
            [[ -z "$2" ]] && {
            echo "Falta el valor para --gainRF"
            exit 1
            }
            GAINRF="$2"
            shift 2
            ;;

        --gainA)
            [[ -z "$2" ]] && {
            echo "Falta el valor para --gainA"
            exit 1
            }
            GAINA="$2"
            shift 2
            ;;

        --freq)
            [[ -z "$2" ]] && {
            echo "Falta el valor para --freq"
            exit 1
            }
            FREQ="$2"
            shift 2
            ;;

        --ppm)
            [[ -z "$2" ]] && {
            echo "Falta el valor para --ppm"
            exit 1
            }
            PPM="$2"
            shift 2
            ;;

        --help|-h)
            show_help
            exit 0
            ;;

        *)
            echo "Error: parámetro desconocido '$1'"
            echo
            show_help
            exit 1
            ;;
    esac
done

echo "=============================================================="
echo "      📻 ESTACIÓN DE RECEPCIÓN ULTRA-LIVIANA (CLI)"
echo
echo "  📻 Frecuencia: $FREQ - modo Narrow FM"
echo "  🕩  Ganancia salida de Audio ajustada en: $GAINA"
echo "  📶 Ganancia RF ajustada en: $GAINRF db"
echo "  🔧 PPM ajustado en: $PPM"
echo "       Rango PPM 76 a 83"
echo "  📌 Desvío de audio limitado a: $AUDIO_BW"
echo
echo "  🛑 Para detener la escucha, presioná: Ctrl + C"
echo "=============================================================="
echo
echo "💡 Recordá que el audio se enviará al dispositivo por defecto."
echo "   Asegurate en pavucontrol de rutear la salida de 'play' hacia"
echo "   la entrada virtual de JS8Call."
echo "=============================================================="

# Ejecución del pipeline
rtl_fm -M fmn -f "$FREQ" -s 250k -r 48k -p "$PPM" -g "$GAINRF" -E dc | \
play -r 48k -t raw -e signed-integer -b 16 -c 1 -V1 - \
highpass 1450 lowpass 1600 gain -l "$GAINA"
