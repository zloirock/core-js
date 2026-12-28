import createService, { type BundleResponse } from '@core-js/service';
import { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';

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

// @ts-expect-error The installed builder determines the core-js version.
createService({ scope: [], version: '4.0' });

const service = createService({
  scope: ['es.array.at'],
  targets: { chrome: '110', configPath: './client', browserslistEnv: 'development' },
  configPath: './app',
  browserslistEnv: 'production',
  ignoreBrowserslistConfig: false,
  exclude: [/^es\.math\./],
  minify: true,
  maxParallelBuilds: 2,
  directory: './cache',
  retain: 1,
  compression: { identity: true, gzip: { level: 9 }, br: false },
  route: '/__core-js',
  delivery: 'fixed',
  warn: (message: string) => console.warn(message),
});

// @ts-expect-error The build limit is numeric.
createService({ scope: [], maxParallelBuilds: '1' });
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
// @ts-expect-error One User-Agent string identifies the visitor.
service.identify({ 'user-agent': ['x'] });
// @ts-expect-error The canonical spelling also takes a single User-Agent.
service.identify({ 'User-Agent': ['x'] });
// @ts-expect-error The default configuration has no explicit build limit.
const explicitLimit: number = createService({ scope: [] }).config.maxParallelBuilds;
// @ts-expect-error The stored identity options are not an input flag.
createService({ scope: [], compression: service.config.compression });
const limit: number | undefined = service.config.maxParallelBuilds;
const { targets } = service.config;
const ignore: boolean | null | undefined = targets?.ignoreBrowserslistConfig;
if (targets?.browsers && typeof targets.browsers === 'object' && 'chrome' in targets.browsers) {
  // @ts-expect-error The nested browser map is a read-only snapshot.
  targets.browsers.chrome = '120';
}
const chosen: string = service.chooseBundle(headers);
const visitor = service.identify(headers);
const visitorEngine: string | undefined = visitor?.engine;
// the other row the visitor could be on, where the string leaves two open
const visitorBase: string | undefined = visitor?.alternate?.version;
const delivery: 'bundle' | 'fixed' = service.config.delivery;
// @ts-expect-error The fixed URL is determined by the route.
service.scriptUrl = '/other';
const fixedUrl: string = service.scriptUrl;
const src: string = service.srcFor(headers);
const versions: string = service.config.versions.coreJS;
const builderVersion: string = service.config.versions.builder;

async function run(): Promise<void> {
  await createServiceWithPlanner({ scope: [] }, createBuildPlan);
  const versioned: typeof service = await createServiceWithPlanner({ scope: ['es.array.at'] },
    async (config, warn) => createBuildPlan(config, warn));
  const { ready, warmed } = versioned.start({ beforeBuckets: () => Promise.resolve(), signal: { aborted: false } });
  await ready;
  const { built, failed } = await warmed;
  const bytes = await service.bundles.get(id, 'identity');
  if (bytes) {
    new Response(bytes);
    new Blob([bytes]);
  }
  const list = await service.bundles.modules(id);
  const cached = await service.bundles.has(id);
  console.log(built.length, failed.length, bytes?.length, list?.length, cached, floor, threshold, engine, share, chosen, versions, url);
  const response: BundleResponse = {
    statusCode: 200,
    getHeader() { return undefined; },
    setHeader() { /* discard headers */ },
    end() { /* discard body */ },
  };
  await service.serve({ method: 'HEAD', headers }, response, id);
  await service.serveScript({ headers }, response);
  // @ts-expect-error A Fetch response cannot set Node response headers.
  await service.serveScript({ headers }, new Response());
  // @ts-expect-error A bundle response needs headers and an end method.
  await service.serve({ headers }, {}, id);
  // @ts-expect-error The service handles framework-independent requests.
  await service.serve({ headers, baseUrl: '/other' }, response, id);
  console.log(delivery, fixedUrl, src, limit);
}

const generation: string = service.plan.generation;

export { run, generation, service };
