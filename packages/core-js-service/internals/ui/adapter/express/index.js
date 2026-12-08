import interceptHTMLResponse from './intercept-html-response.js';

export default function createAdapter(service) {
  const { config, warn } = service;
  const bundleRoute = new RegExp(`^${ config.route.replaceAll(/[$()*+.?[\\\]^{|}]/g, '\\$&') }/(?<bundleId>[\\da-f]{1,64})\\.js$`);

  // the fixed address is answered only in its own mode: in the other one nothing points at it
  const isFixed = config.delivery === 'fixed';

  return async function middleware(request, response, next) {
    const path = request.path ?? request.url.split('?', 1)[0];
    const found = bundleRoute.exec(path);
    const isScriptRoute = isFixed && path === service.scriptUrl;

    // Express before 5 does not await a middleware, and an unheard rejection ends the process - so
    // nothing leaves: a page goes out as without us, the bundle route to the framework's error handling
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

    // the waiting happens HERE, before the interception is installed: by the time there is
    // traffic the baseline is long ready, and the wait removes a whole "not there yet" branch
    try {
      await ready;
    } catch {
      isBaselineReady = false;
    }

    if (found !== null) return service.serve(request, response, found.groups.bundleId);
    // without a baseline it answers `503` itself - a statement about the moment, not about the page
    if (isScriptRoute) return service.serveScript(request, response);

    // a baseline that could not be built takes the page out of OUR hands, not the visitor's: it
    // is served exactly as it would be without this middleware. failing the request instead would
    // turn a missing bundle into a site-wide outage
    if (!isBaselineReady) {
      warn('adapter:no-baseline', 'the baseline bundle could not be built, so no polyfill tag is being '
        + 'inserted - the pages are served exactly as they would be without this middleware');
      return next();
    }

    // read HERE and not at the flush: a router restores what it stripped as soon as this middleware
    // hands the request on, and by the time the application writes the body it is gone
    const baseUrl = request.baseUrl ?? '';

    interceptHTMLResponse(request, response, baseUrl, service);

    return next();
  }
}
