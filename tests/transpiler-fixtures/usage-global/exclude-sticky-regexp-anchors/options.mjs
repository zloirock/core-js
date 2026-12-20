// usage-global sticky-anchor lock: `/array/y` matches no module and fails unmatched-exclude validation.
export default {
  plugins: [
    ['@core-js', {
      method: 'usage-global',
      version: '4.0',
      targets: { ie: 11 },
      exclude: [/array/y],
    }],
  ],
};
