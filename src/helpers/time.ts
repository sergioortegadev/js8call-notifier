export const timeLog = (timeZone = 'America/Argentina/Cordoba'): string => {
  const time = Temporal.Now.zonedDateTimeISO(timeZone)
    .toPlainTime()
    .toString({ smallestUnit: 'second' });

  return `  ${time} - `;
};

export const getTimestamp = (timeZone = 'America/Argentina/Cordoba'): string => {
  return Temporal.Now.zonedDateTimeISO(timeZone)
    .toPlainDateTime()
    .toString({ smallestUnit: 'second' })
    .replace('T', ' ');
};
