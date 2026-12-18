import type createService from "./index.js";

type Options = Parameters<typeof createService>[0];
type Service = ReturnType<typeof createService>;

export type Middleware = ((request: any, response: any, next: (error?: unknown) => void) => Promise<void>) & {
  /** Service instance used by the middleware. */
  service: Service;
};

/**
 * Serves bundles and inserts blocking script tags in HTML responses.
 * Register after compression middleware and before page handlers.
 */
declare function polyfillService(options: Options): Middleware;

export default polyfillService;
