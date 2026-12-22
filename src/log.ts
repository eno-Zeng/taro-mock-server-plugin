export const log = (
  enabled: boolean,
  ...args: Parameters<typeof console.log>
) => {
  if (enabled) console.log(...args);
};
