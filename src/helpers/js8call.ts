export interface JS8CallPacket {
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
    [key: string]: unknown;
  };
}

export const parseSenderFromText = (text: string, fallback = 'Actividad Waterfall'): string => {
  const trimmed = text.trim();
  const explicitFrom = trimmed.match(/^([A-Z0-9a-z-]+):/);

  if (explicitFrom?.[1]) {
    return explicitFrom[1];
  }

  return fallback;
};

export const normalizeMessageText = (text: string): string => {
  return text.replace(/\s+/g, ' ').trim();
};

export const buildJs8CallPayload = (message: string): string => {
  return JSON.stringify({
    type: 'TX.SEND_MESSAGE',
    value: message,
    params: {},
  });
};

export type speedOp = 0 | 1 | 2 | 4 | 8;

export const buildSetSpeedPayload = (speed: speedOp): string => {
  // 0 = normal, 1 = fast, 2 = turbo, 4 = slow
  return JSON.stringify({
    type: 'MODE.SET_SPEED',
    value: '',
    params: { SPEED: speed },
  });
};

export const buildGetSpeedPayload = (): string => {
  return JSON.stringify({
    type: 'MODE.GET_SPEED',
    value: '',
    params: {},
  });
};
