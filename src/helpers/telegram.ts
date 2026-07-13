export const sendTelegramMessage = async (
  text: string,
  token: string | (() => never),
  chatId: string | (() => never),
  timeLogger: () => string = () => ''
): Promise<void> => {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
      }),
    });

    if (!response.ok) {
      const errData = await response.json();
      console.error(`${timeLogger()} ❌ Error de la API de Telegram: ${errData}`);
    }
  } catch (error) {
    console.error(`${timeLogger()} ❌ Error de red al conectar con Telegram: ${error}`);
  }
};
