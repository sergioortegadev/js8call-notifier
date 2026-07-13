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
