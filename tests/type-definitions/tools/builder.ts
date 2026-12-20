import builder from '@core-js/builder';

const a: Promise<{ script: string }> = builder({ targets: { node: 17 } });
const b: { script: string } = await builder({ targets: { node: 17 } });

await builder();
await builder({});
await builder({ modules: 'core-js/actual' });
await builder({ modules: 'es.array.push' });
await builder({ modules: /^es\.array\./ });
await builder({ modules: ['core-js/actual', /^es\.array\./] });
await builder({ exclude: 'core-js/actual' });
await builder({ exclude: 'es.array.push' });
await builder({ exclude: /^es\.array\./ });
await builder({ exclude: ['core-js/actual', /^es\.array\./] });
await builder({ modules: null });
await builder({ modules: undefined, exclude: undefined });
await builder({ exclude: null });
await builder({ modules: 'core-js/actual', exclude: /^es\.array\./ });
await builder({ targets: '> 1%' });
await builder({ targets: ['defaults', 'last 5 versions'] });
await builder({ targets: { esmodules: true, node: 'current', browsers: ['> 1%'] } });
await builder({ targets: { chrome: '26', firefox: 4 } });
await builder({ targets: { browsers: { chrome: '26', firefox: 4 } } });
await builder({ targets: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } });
await builder({ targets: { browsers: { and_chr: 80, and_ff: 68, ie_mob: 11, ios_saf: '12.2', op_mob: 40 } } });
await builder({ targets: { chrome: '26', firefox: 4, esmodules: true, node: 'current', browsers: ['> 1%'] } });
await builder({ format: 'bundle' });
await builder({ format: 'esm' });
await builder({ format: 'cjs' });
await builder({ format: null });
await builder({ filename: '/foo/bar/baz.js' });
await builder({ summary: { comment: true } });
await builder({ summary: { comment: { size: true } } });
await builder({ summary: { comment: { size: false, modules: true } } });
await builder({ summary: { console: true } });
await builder({ summary: { console: { size: true } } });
await builder({ summary: { console: { size: false, modules: true } } });
await builder({ summary: { console: { size: false, modules: true }, comment: { size: false, modules: true } } });
await builder({ summary: null });
await builder({ summary: { comment: null, console: null } });
await builder({
  modules: 'core-js/actual',
  exclude: /^es\.array\./,
  targets: {
    android: 1,
    bun: '1',
    chrome: 1,
    'chrome-android': '1',
    cloudflare: 'latest',
    deno: 1,
    edge: '1',
    electron: 1,
    firefox: '1',
    'firefox-android': 1,
    gas: 'latest',
    hermes: '1',
    ie: 1,
    ios: '1',
    ladybird: '2026.47.7',
    opera: 1,
    'opera-android': '1',
    quest: '1',
    'react-native': 1,
    rhino: '1',
    safari: 1,
    samsung: '1',
    'yandex-android': '1',
    node: 'current',
    esmodules: true,
    browsers: ['> 1%'],
  },
  format: 'bundle',
  minify: false,
  filename: '/foo/bar/baz.js',
  summary: {
    console: { size: false, modules: true },
    comment: { size: false, modules: true },
  },
});

// @ts-expect-error
builder({ format: 'amd' });
// @ts-expect-error
builder({ filename: true });
// @ts-expect-error
builder({ summary: 'all' });
// @ts-expect-error
builder({ summary: { console: 'show' } });
// @ts-expect-error
builder({ summary: { comment: { invalidKey: true } } });
// @ts-expect-error
builder({ targets: 123 });
// @ts-expect-error
builder({ invalidOption: true });
