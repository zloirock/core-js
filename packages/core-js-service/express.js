import createAdapter from './internals/ui/adapter/express/index.js';
import createService from './index.js';

export default function polyfillService(options) {
  const service = createService(options);
  const middleware = createAdapter(service);

  middleware.service = service;

  return middleware;
}
