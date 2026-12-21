import interceptHTMLResponse from './intercept-html-response.js';

export default function createAdapter(service, warn) {
  const { config } = service;
  const bundleRoute = new RegExp(`^${ config.route.replaceAll(/[$()*+.?[\\\]^{|}]/g, '\\$&') }/(?<bundleId>[\\da-f]{1,64})\\.js$`);

  const isFixed = config.delivery === 'fixed';

  return async function middleware(request, response, next) {
    const path = request.path ?? request.url.split('?', 1)[0];
    const found = bundleRoute.exec(path);
    const isScriptRoute = isFixed && path === service.scriptUrl;

    // Express 4 does not forward rejected middleware promises to its error handler.
    try {
      return await answer(request, response, next, found, isScriptRoute);
    } catch (error) {
      warn('adapter:failed', `the polyfill middleware could not answer ${ path } (${ error.message })`);
      return found === null && !isScriptRoute ? next() : next(error);
    }
  };

  async function answer(request, response, next, found, isScriptRoute) {
    const { ready } = service.start();
    let isBaselineReady = true;

    try {
      await ready;
    } catch {
      isBaselineReady = false;
    }

    if (found !== null) return service.serve(request, response, found.groups.bundleId);
    if (isScriptRoute) return service.serveScript(request, response);

    // Keep the page handler available when the baseline build fails.
    if (!isBaselineReady) {
      warn('adapter:no-baseline', 'the baseline bundle could not be built, so no polyfill tag is being '
        + 'inserted - the pages are served exactly as they would be without this middleware');
      return next();
    }

    // Capture the mount path before Express restores it as routing continues.
    const baseUrl = request.baseUrl ?? '';

    interceptHTMLResponse(request, response, baseUrl, service, warn);

    return next();
  }
}
