export default function interceptMethod(response, name, handler) {
  const original = response[name];
  let delegate = handler;

  function intercepted(...args) {
    return delegate.apply(this, args);
  }

  response[name] = intercepted;
  return function restore() {
    // Later middleware may still call the captured interceptor.
    delegate = original;
    if (response[name] === intercepted) response[name] = original;
  };
}
