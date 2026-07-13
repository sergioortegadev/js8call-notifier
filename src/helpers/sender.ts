/* eslint-disable no-console */
import dgram from 'node:dgram';
import { timeLog } from './time.js';
import { buildJs8CallPayload, buildSetSpeedPayload, type speedOp } from './js8call.js';

export interface SenderConfig {
  intervalMinutes: number;
  message: string;
}

export const parseSenderArgs = (argv: string[] = process.argv.slice(2)): number | undefined => {
  const senderFlagIndex = argv.findIndex(
    (arg) => arg === '--sender' || arg.startsWith('--sender=')
  );

  if (senderFlagIndex === -1) {
    return undefined;
  }

  const rawValue = argv[senderFlagIndex].startsWith('--sender=')
    ? argv[senderFlagIndex].slice('--sender='.length)
    : argv[senderFlagIndex + 1];

  if (!rawValue) {
    return undefined;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : undefined;
};

export const resolveSenderConfig = (
  argv: string[] = process.argv.slice(2),
  env: NodeJS.ProcessEnv = process.env
): SenderConfig => {
  const cliInterval = parseSenderArgs(argv);
  const envInterval = env.JS8CALL_SENDER_INTERVAL_MINUTES;
  const parsedEnvInterval = envInterval ? Number.parseInt(envInterval, 10) : undefined;
  const intervalMinutes = cliInterval ?? parsedEnvInterval ?? 15;
  const safeIntervalMinutes =
    Number.isFinite(intervalMinutes) && intervalMinutes > 0 ? intervalMinutes : 15;
  const message = (env.JS8CALL_SENDER_MESSAGE || '').trim() || 'ST OK';

  return {
    intervalMinutes: safeIntervalMinutes,
    message,
  };
};

export const startPeriodicSender = (
  server: dgram.Socket,
  getPeer: () => { address: string; port: number } | null,
  config?: SenderConfig
): void => {
  const senderConfig = config ?? resolveSenderConfig();
  const intervalMs = senderConfig.intervalMinutes * 60 * 1000;

  const sendMessage = () => {
    const peer = getPeer();
    if (!peer) return; // no debería pasar, pero por las dudas

    const speeds: speedOp[] = [1, 0, 4];
    let index = 0;

    const sendNext = () => {
      if (index >= speeds.length) return;

      const speed = speeds[index];
      index += 1;

      const speedPayload = buildSetSpeedPayload(speed);

      server.send(speedPayload, peer.port, peer.address, (error) => {
        if (error) console.error(`${timeLog()} ❌ No se pudo cambiar la velocidad: ${error}`);
        else console.log(`${timeLog()} 🚀 Velocidad cambiada a ${speed}`);
      });

      const payload = buildJs8CallPayload(senderConfig.message);
      server.send(payload, peer.port, peer.address, (error) => {
        if (error) {
          console.error(
            `${timeLog()} ❌ No se pudo enviar el mensaje periódico a JS8Call: ${error}`
          );
          return;
        }
        console.log(
          `${timeLog()} 📡 Mensaje JS8Call enviado: '${senderConfig.message}' en velocidad ${speed}`
        );
      });

      if (index < speeds.length) {
        setTimeout(sendNext, 45000);
      }
    };

    sendNext();
  };

  sendMessage(); // ahora sí, mandamos el primero de una porque ya tenemos peer garantizado
  console.log(
    `${timeLog()} 📡 Envío periódico de JS8Call activado cada ${senderConfig.intervalMinutes} minuto(s)`
  );

  setInterval(sendMessage, intervalMs);
};
