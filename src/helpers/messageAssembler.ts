export const MESSAGE_FINAL_MARKER = '♢';
export const MESSAGE_ASSEMBLY_TIMEOUT_MS = 30_000;

interface PendingMessage<TMeta> {
  fragments: string[];
  timer?: NodeJS.Timeout;
  metadata?: TMeta;
}

export interface MessageReassembler<TMeta = undefined> {
  processFragment(sender: string, text: string, metadata?: TMeta): void;
  flushPending(): void;
}

export interface MessageMetadata {
  snr?: string;
  offset?: string;
}

/*
 * Unir mensajes largos
 */
export const createMessageReassembler = <TMeta = undefined>(
  onComplete: (sender: string, message: string, metadata?: TMeta) => void | Promise<void>,
  timeoutMs: number = MESSAGE_ASSEMBLY_TIMEOUT_MS
): MessageReassembler<TMeta> => {
  const pendingBySender = new Map<string, PendingMessage<TMeta>>();

  const finalizeMessage = (sender: string, pending: PendingMessage<TMeta>): void => {
    if (pending.timer) {
      clearTimeout(pending.timer);
    }

    pendingBySender.delete(sender);

    const assembledMessage = pending.fragments.join(' ').replace(/\s+/g, ' ').trim();
    if (assembledMessage) {
      void onComplete(sender, assembledMessage, pending.metadata);
    }
  };

  const processFragment = (sender: string, text: string, metadata?: TMeta): void => {
    const cleanText = text.trim();
    if (!cleanText) {
      return;
    }

    let pending = pendingBySender.get(sender);
    if (!pending) {
      pending = { fragments: [] };
      pendingBySender.set(sender, pending);
    }

    if (metadata !== undefined) {
      pending.metadata = metadata;
    }

    if (pending.timer) {
      clearTimeout(pending.timer);
    }

    const markerIndex = cleanText.indexOf(MESSAGE_FINAL_MARKER);
    if (markerIndex !== -1) {
      const beforeMarker = cleanText.slice(0, markerIndex);
      if (beforeMarker.trim()) {
        pending.fragments.push(beforeMarker);
      }
      finalizeMessage(sender, pending);
      return;
    }

    pending.fragments.push(cleanText);
    pending.timer = setTimeout(() => {
      finalizeMessage(sender, pending!);
    }, timeoutMs);
  };

  const flushPending = (): void => {
    for (const [sender, pending] of pendingBySender.entries()) {
      finalizeMessage(sender, pending);
    }
  };

  return {
    processFragment,
    flushPending,
  };
};
