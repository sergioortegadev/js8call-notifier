/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */
import dgram from 'node:dgram';
import { appendFile } from 'node:fs/promises';
import dotenv from 'dotenv';
import { createMessageReassembler, MessageMetadata } from './helpers/messageAssembler.js';
import { getTimestamp, timeLog } from './helpers/time.js';
import { sendTelegramMessage } from './helpers/telegram.js';
import { JS8CallPacket, normalizeMessageText, parseSenderFromText } from './helpers/js8call.js';
import { hearthbeat } from './helpers/hearthbeat.js';
import { startPeriodicSender } from './helpers/sender.js';
import { LOG_FILE_PATH, TELEGRAM_CHAT_ID, TELEGRAM_TOKEN, UDP_PORT } from './config/config.js';

dotenv.config();

// HEARTBEAT - Mensaje status del sistema ok cada 30 minutos vía Telegram.
hearthbeat();
// SENDER - Mensaje status del sistema ok vía radio (JS8Call).
let js8Peer: { address: string; port: number } | null = null;
let senderStarted = false;

// Unir mensajes largos
const reassembler = createMessageReassembler<MessageMetadata>(async (sender, message, metadata) => {
  const timestamp = getTimestamp();
  const cleanText = normalizeMessageText(message);
  const snr = metadata?.snr !== undefined ? `${metadata.snr} dB` : 'N/A';
  const offset = metadata?.offset ? `${metadata.offset} Hz` : 'N/A';
  const logLine = `${timestamp} | ${sender} | ${snr} | ${cleanText}\n`;

  console.log(`\n📥 ${timeLog()} Mensaje completo recibido de ${sender}`);
  console.log(`📝 Mensaje: ${cleanText}`);

  await appendFile(LOG_FILE_PATH, logLine, 'utf8');

  const telegramAlert = `📩 *New Message* - *JS8Call*\n👤 *De:* ${sender}\n📊 *SNR:* ${snr} | 🎯 *Tone/Offset:* ${offset} | ⏰ *Time:* ${timeLog()}\n\n📝 *Mensaje:*\`${cleanText}\`\n`;
  await sendTelegramMessage(telegramAlert, TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, timeLog);
});

// Crear el socket servidor UDP
const server = dgram.createSocket('udp4');

server.on('error', (err) => {
  console.error(`${timeLog()} ❌ Error en el socket UDP:\n${err.stack}`);
  server.close();
});

// Escuchar los mensajes entrantes de JS8Call
server.on('message', async (msg, rinfo) => {
  js8Peer = { address: rinfo.address, port: rinfo.port };

  if (!senderStarted) {
    senderStarted = true;
    startPeriodicSender(server, () => js8Peer);
    console.log(
      `${timeLog()} 🎯 Primer paquete de JS8Call recibido de ${rinfo.address}:${rinfo.port} — sender activado`
    );
  }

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

      let from = packet.params?.FROM || '';
      if (!from || from.toUpperCase() === 'DESCONOCIDO') {
        from = parseSenderFromText(text);
      }

      const cleanText = normalizeMessageText(text);

      console.log(`\n📥 ${timeLog()} Fragmento recibido de ${from} (SNR: ${snr})`);
      console.log(`📝 Fragmento: ${cleanText}`);

      reassembler.processFragment(from, cleanText, {
        snr,
        offset,
      });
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
    `\n${timeLog()} 📡 Servidor escuchando UDP de JS8Call en ${address.address}:${address.port}`
  );
  console.log(
    `\n   👀 Monitoreo activo. Dejar este script corriendo 🚀\n\n   Check entrada audio en JS8Call. Ganancia en script de escucha. Rango ppm 76-83\n`
  );
});

server.bind(UDP_PORT, '127.0.0.1');
