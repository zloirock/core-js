// Stateful regex (`/g`) in `include` forces `es.array.at` under a modern target that omits it.
export default {
  plugins: [
    ['@core-js', {
      method: 'entry-global',
      version: '4.0',
      targets: { chrome: 135 },
      include: [/^es\.array\.at$/g],
    }],
  ],
};
