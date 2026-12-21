import createService from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';
import polyfillService from '@core-js/service/express';

interface GzipOptions {
  level?: number;
}
interface BrotliOptions {
  params?: Record<number, number | boolean>;
}
interface DictionaryOptions {
  dictionary: Uint8Array;
}
const gzip: GzipOptions = { level: 9 };
const br: BrotliOptions = { params: { 1: 4 } };
createService({ scope: [], compression: { gzip, br } });
const emptyDictionary: DictionaryOptions = { dictionary: new Uint8Array(0) };
createService({ scope: [], compression: { gzip: emptyDictionary, br: emptyDictionary } });
// @ts-expect-error Compressor options must be an options object or a boolean.
createService({ scope: [], compression: { gzip: [] } });
// @ts-expect-error A compressor callback is not an options object.
createService({ scope: [], compression: { br: () => true } });

const service = createService({
  scope: ['es.array.at'],
  targets: { chrome: '110', configPath: './client', browserslistEnv: 'development' },
  version: 'node_modules',
  configPath: './app',
  browserslistEnv: 'production',
  ignoreBrowserslistConfig: false,
  exclude: [/^es\.math\./],
  minify: true,
  directory: './cache',
  retain: 1,
  compression: { identity: true, gzip: { level: 9 }, br: false },
  route: '/__core-js',
  delivery: 'fixed',
  warn: (message: string) => console.warn(message),
});

const id: string = service.plan.baseline.bundleId;
const floor: string | undefined = service.plan.baseline.targets?.chrome;
const threshold: string | undefined = service.plan.byEngine.get('chrome')?.[0].version;

// @ts-expect-error The service owns its engine index.
service.plan.byEngine.clear();
// @ts-expect-error Diagnostics cannot change the warm-up queue.
service.plan.buckets.pop();
// @ts-expect-error Configuration is read-only.
service.config.route = '/other';
// @ts-expect-error Warning keys belong to the service.
service.warn('test', 'message');
// @ts-expect-error Only the service writes bundles.
service.bundles.put(id, { modules: [], script: '' });
// @ts-expect-error The service prunes after warm-up.
service.bundles.prune();

const engine: string = service.plan.buckets[0].targets.chrome;
const share: number = service.plan.buckets[0].share;
const url: string = service.urlOf(id);
const headers = { 'user-agent': 'x', 'accept-encoding': ['gzip', 'identity'] } as const;
const chosen: string = service.chooseBundle(headers);
const visitor = service.identify(headers);
const visitorEngine: string | undefined = visitor?.engine;
// the other row the visitor could be on, where the string leaves two open
const visitorBase: string | undefined = visitor?.alternate?.version;
const markup: string = service.scriptTag('<head>', { src: url, csp: ["default-src 'self'", "script-src 'none'"] });
const delivery: 'bundle' | 'fixed' = service.config.delivery;
const fixedUrl: string = service.scriptUrl;
const src: string = service.srcFor(headers);
const versions: string = service.config.versions.coreJS;
const builderVersion: string = service.config.versions.builder;

async function run(): Promise<void> {
  const versioned: typeof service = await createServiceWithPlanner({ scope: ['es.array.at'] },
    async (config, warn) => createBuildPlan(config, warn));
  const { ready, warmed } = versioned.start({ beforeBuckets: () => Promise.resolve(), signal: { aborted: false } });
  await ready;
  const { built, failed } = await warmed;
  const bytes = await service.bundles.get(id, 'identity');
  const list = await service.bundles.modules(id);
  const cached = await service.bundles.has(id);
  console.log(built.length, failed.length, bytes?.length, list?.length, cached, floor, threshold, engine, share, chosen, markup, versions, url);
  await service.serve({ method: 'HEAD', baseUrl: '/app', headers }, {}, id);
  await service.serveScript({ headers }, {});
  console.log(delivery, fixedUrl, src);
}

const middleware = polyfillService({ scope: ['es.array.at'] });
const carried: string = middleware.service.plan.baseline.bundleId;
const generation: string = service.plan.generation;

export { run, middleware, carried, generation, service };
