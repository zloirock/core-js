// Frozen Error (Object.freeze + non-writable `.message`): naive mutation throws a secondary
// TypeError; the plugin must surface a clean wrapper Error without mutating the thrown object.
export default {
  plugins: [
    ['@core-js', {
      method: 'usage-pure',
      version: '4.0',
      targets: { ie: 11 },
      shouldInjectPolyfill: () => {
        const error = new Error('user callback failed');
        Object.defineProperty(error, 'message', { writable: false });
        throw Object.freeze(error);
      },
    }],
  ],
};
