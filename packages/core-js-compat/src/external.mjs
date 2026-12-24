export default {
  modules: {
    bun: '0.1.1',
    chrome: '61',
    cloudflare: true,
    deno: '1.0',
    edge: '16',
    firefox: '60',
    ladybird: '2026.47.7',
    node: '13.2',
    safari: '10.1',
  },
  'arrow-functions': {
    chrome: '45',
    edge: '12',
    firefox: '22',
    hermes: '0.7',
    ladybird: '2026.47.7',
    'react-native': '0.70',
    rhino: '1.7.13',
    safari: '10',
  },
  'shorthand-properties': {
    // V8 < 4.7 parses shorthand `get` and `set` as accessors
    chrome: '47', // '43',
    edge: '12',
    firefox: '33',
    hermes: '0.7',
    ladybird: '2026.47.7',
    'react-native': '0.70',
    rhino: '1.7.14',
    safari: '9',
  },
  // `\u{...}` in strings, in identifiers Firefox supports it only from 53
  'unicode-escapes': {
    chrome: '44',
    edge: '12',
    firefox: '40',
    hermes: '0.2.1',
    ladybird: '2026.47.7',
    rhino: '1.7.15',
    safari: '9',
  },
};
