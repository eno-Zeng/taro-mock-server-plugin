export const useLogger = () => {
  let enabledLogger = false;
  const logger = (...args: Parameters<typeof console.log>) => {
    if (!enabledLogger) return;
    console.log(...args);
  };

  const initLogger = (enabled: boolean) => {
    enabledLogger = enabled;
  };

  return { logger, initLogger };
}