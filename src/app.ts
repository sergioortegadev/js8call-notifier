/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */
import dgram from 'node:dgram';
import dotenv from 'dotenv';

dotenv.config();

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const UDP_PORT = parseInt(process.env.JS8CALL_UDP_PORT || '2242', 10);

if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) {
  console.error('❌ Error: Faltan credenciales en el archivo .env');
  process.exit(1);
}

// Interfaz para parsear el JSON que envía JS8Call
interface JS8CallPacket {
  type: string;
  value?: string;
  params?: {
    TEXT?: string;
    DIAL?: number;
    OFFSET?: number;
    SNR?: number;
    FROM?: string;
    TO?: string;
    CMD?: string;
    [key: string]: any;
  };
}

export const timeLog = (timeZone = 'America/Argentina/Cordoba'): string => {
  const time = Temporal.Now.zonedDateTimeISO(timeZone)
    .toPlainTime()
    .toString({ smallestUnit: 'second' });
  return `  ${time} - `;
};

// Función para enviar el formato de texto a Telegram via HTTPS
const sendTelegramMessage = async (text: string): Promise<void> => {
  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: text,
        parse_mode: 'Markdown',
      }),
    });

    if (!response.ok) {
      const errData = await response.json();
      console.error(`${timeLog()} ❌ Error de la API de Telegram: ${errData}`);
    }
  } catch (error) {
    console.error(`${timeLog()} ❌ Error de red al conectar con Telegram: ${error}`);
  }
};

// HEARTBEAT CADA 15 MINUTOS - Sistema ok
const QUINCE_MINUTOS = 15 * 60 * 1000;
setInterval(async () => {
  const heartbeatMsg = `🟢 *Status Sistema Ok* 📻\n⏰ *Time:* \`${timeLog().replace(' - ', '').trim()}\`\nEl notificador sigue activo y escuchando el waterfall.`;
  await sendTelegramMessage(heartbeatMsg);
}, QUINCE_MINUTOS);

// Crear el socket servidor UDP
const server = dgram.createSocket('udp4');

server.on('error', (err) => {
  console.error(`${timeLog()} ❌ Error en el socket UDP:\n${err.stack}`);
  server.close();
});

// Escuchar los mensajes entrantes de JS8Call
// eslint-disable-next-line @typescript-eslint/no-unused-vars
server.on('message', async (msg, rinfo) => {
  try {
    // JS8Call suele enviar un espacio o caracteres antes del JSON limpio, limpiamos el string
    const rawData = msg.toString().trim();

    // Buscamos dónde empieza el JSON real si viene con bytes de cabecera
    const jsonStart = rawData.indexOf('{');
    if (jsonStart === -1) return;

    const cleanJson = rawData.substring(jsonStart);
    const packet: JS8CallPacket = JSON.parse(cleanJson);

    // Tipos de paquetes que nos interesan:
    // RX.DIRECTED (Mensajes dirigidos a vos o a @ALLCALL)
    // RX.ACTIVITY (Líneas genéricas que caen en el waterfall)
    if (packet.type === 'RX.DIRECTED' || packet.type === 'RX.ACTIVITY') {
      const text = (packet.value || packet.params?.TEXT || '').trim();
      const snr = packet.params?.SNR !== undefined ? `${packet.params.SNR} dB` : 'N/A';
      const offset = packet.params?.OFFSET ? `${packet.params.OFFSET} Hz` : 'N/A';

      if (!text) return;

      // PARSEO INTELIGENTE DEL INDICATIVO
      let from = packet.params?.FROM || '';

      // Si el campo FROM está vacío, es 'Desconocido' o un string genérico, intentamos extraerlo del texto
      if (!from || from.toUpperCase() === 'DESCONOCIDO') {
        // Busca patrones tipo "XXXX-X:" o "XU1AAA:" al inicio del mensaje
        const match = text.match(/^([A-Z0-9a-z-]+):/);
        if (match && match[1]) {
          from = match[1]; // Extrae "XXXX-X" de "XXXX-X: MESSAGE"
        } else {
          from = 'Actividad Waterfall'; // En lugar de Desconocido, queda más claro el contexto de radio
        }
      }

      console.log(`\n📥 ${timeLog()} Mensaje recibido y decodificado de ${from} (SNR: ${snr})`);

      // Armamos un mensaje bien estructurado para ver en el celular
      const telegramAlert = `📩 *New Message* - *JS8Call*\n
👤 *De:* ${from}
📊 *SNR:* ${snr} | 🎯 *Tone/Offset:* ${offset} | ⏰ *Time:* ${timeLog()}

📝 *Mensaje:*
\`${text}\`\n`;

      await sendTelegramMessage(telegramAlert);
    }
  } catch (e) {
    console.log('  Paquetes ignorados de JS8Call que no son JSON válidos:');
    console.log(e);
    // Ignoramos paquetes de JS8Call que no sean JSON válidos (como pings de control)
  }
});

// Levantar el servidor
server.on('listening', () => {
  const address = server.address();
  console.log(
    `${timeLog()} 📡 Servidor escuchando UDP de JS8Call en ${address.address}:${address.port}`
  );
  console.log(
    `🚀 Monitoreo activo. Dejar este script corriendo.\n\n   Check Ganancia y entrada audio en JS8Call\n`
  );
});

server.bind(UDP_PORT, '127.0.0.1');
