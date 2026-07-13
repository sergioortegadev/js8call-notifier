import { TELEGRAM_CHAT_ID, TELEGRAM_TOKEN } from '../config/config.js';

/*
 * HEARTBEAT - Mensaje status del sistema ok cada 30 minutos.
 */
import { sendTelegramMessage } from './telegram.js';
import { timeLog } from './time.js';
export const hearthbeat = () => {
  const MEDIA_HORA = 30 * 60 * 1000;

  setInterval(async () => {
    const heartbeatMsg = `🟢 *Status Sistema Ok* 📻\n⏰ *Time:* \`${timeLog().replace(' - ', '').trim()}\`\nEl notificador sigue activo y escuchando el waterfall.`;
    await sendTelegramMessage(heartbeatMsg, TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, timeLog);
  }, MEDIA_HORA);
};
