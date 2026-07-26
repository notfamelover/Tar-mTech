/**
 * Stub for future physical machine / IoT signalling.
 * Currently only logs; simulation runs entirely in the browser.
 */
export const MachineBridge = {
  start(operationId: string): void {
    console.info(`[MachineBridge] start signal → ${operationId}`);
  },
  stop(operationId: string): void {
    console.info(`[MachineBridge] stop signal → ${operationId}`);
  },
  complete(operationId: string): void {
    console.info(`[MachineBridge] complete signal → ${operationId}`);
  },
};
