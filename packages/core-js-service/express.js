import createAdapter from './internals/ui/adapter/express/index.js';
import createRuntime from './service.js';

export default function polyfillService(options) {
  const { service, warn } = createRuntime(options);
  const middleware = createAdapter(service, warn);

  middleware.service = service;

  return middleware;
}
