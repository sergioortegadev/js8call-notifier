import dotenv from 'dotenv';

dotenv.config();

const configError = () => {
  console.error(`   No se encuentran las credenciales en .env`);
  process.exit(1);
};

export const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN ? process.env.TELEGRAM_TOKEN : configError;
export const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID
  ? process.env.TELEGRAM_CHAT_ID
  : configError;
export const UDP_PORT = parseInt(process.env.JS8CALL_UDP_PORT || '2242', 10);
export const LOG_FILE_PATH = './js8call-messages.log';
export const JS8CALL_SENDER_INTERVAL_MINUTES = process.env.JS8CALL_SENDER_INTERVAL_MINUTES;
export const JS8CALL_SENDER_MESSAGE = process.env.JS8CALL_SENDER_MESSAGE;
