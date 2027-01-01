export const useLogger = () => {
  let enabledLogger = true;
  const logger = (...args: Parameters<typeof console.log>) => {
    if (!enabledLogger) return;
    console.log(...args);
  };

  const initLogger = (enabled: boolean) => {
    enabledLogger = enabled;
  };

  return { logger, initLogger };
}