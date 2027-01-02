import createService, { type BundleRequest, type BundleResponse } from '@core-js/service';
import fromIndex, { type Options } from '@core-js/service/index.js';
import createContainerService, { createServiceWithPlanner } from '@core-js/service/container';
import createBuildPlan from '@core-js/service/container/build-plan';

interface StreamOptions {
  rejectGarbageAfterEnd: boolean;
}
const stream: StreamOptions = { rejectGarbageAfterEnd: true };
createService({ scope: [], compression: { gzip: stream, br: stream }, targets: null });
type ExactOptional = { value: undefined } extends { value?: string } ? false : true;
type Assert<T extends true> = T;
type RejectsUndefined = { targets: undefined } extends Pick<Options, 'targets'> ? false : true;
type CheckTargets = Assert<RejectsUndefined extends ExactOptional ? true : false>;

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

const options: Options = {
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
};
const service: ReturnType<typeof createService> = fromIndex(options);
const path: string | undefined = service.config.targets?.configPath;
const environment: string | undefined = service.config.targets?.browserslistEnv;

// @ts-expect-error The build limit is numeric.
createService({ scope: [], maxParallelBuilds: '1' });
const id: string = service.plan.baseline.bundleId;
const floor: string | undefined = service.plan.baseline.targets?.chrome;
const threshold: string | undefined = service.plan.byEngine.get('chrome')?.[0]?.version;

// @ts-expect-error The service owns its engine index.
service.plan.byEngine.clear();
// @ts-expect-error Diagnostics cannot change the warm-up queue.
service.plan.buckets.pop();
// @ts-expect-error Configuration is read-only.
service.config.route = '/other';
// @ts-expect-error The build limit is read-only too.
service.config.maxParallelBuilds = 1;
// @ts-expect-error Warning keys belong to the service.
service.warn('test', 'message');
// @ts-expect-error Only the service writes bundles.
service.bundles.put(id, { modules: [], script: '' });
// @ts-expect-error The service prunes after warm-up.
service.bundles.prune();

createService({ scope: [], warn: null });
const engine: string | undefined = service.plan.buckets[0]?.targets.chrome;
const share: number | undefined = service.plan.buckets[0]?.share;
for (const bucket of service.plan.buckets) {
  // @ts-expect-error A bucket can target other engines only.
  const required: string = bucket.targets.chrome;
}
if (service.plan.baseline.targets) {
  // @ts-expect-error A baseline can also omit Chrome.
  const required: string = service.plan.baseline.targets.chrome;
}
const url: string = service.urlOf(id);
const headers = { 'user-agent': 'x', 'accept-encoding': ['gzip', 'identity'] } as const;
// @ts-expect-error One User-Agent string identifies the visitor.
service.identify({ 'user-agent': ['x'] });
// @ts-expect-error The canonical spelling also takes a single User-Agent.
service.identify({ 'User-Agent': ['x'] });
// @ts-expect-error The uppercase spelling also takes a single User-Agent.
service.identify({ 'USER-AGENT': ['x'] });
function identifyVisitor<T extends BundleRequest['headers']>(fields: T) {
  return service.identify(fields);
}
identifyVisitor({ 'USER-AGENT': 'x', 'Accept-Encoding': ['br', 'gzip'] });
interface IncomingHeaders {
  [name: string]: string | string[] | undefined;
  'user-agent'?: string;
  'set-cookie'?: string[];
}
declare const incoming: IncomingHeaders;
identifyVisitor(incoming);
service.identify(incoming);
// @ts-expect-error The default configuration has no explicit build limit.
const explicitLimit: number = createService({ scope: [] }).config.maxParallelBuilds;
// @ts-expect-error The stored identity options are not an input flag.
createService({ scope: [], compression: service.config.compression });
const limit: number | undefined = service.config.maxParallelBuilds;
const { targets } = service.config;
const ignore: boolean | undefined = targets?.ignoreBrowserslistConfig;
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
export const { identify, chooseBundle, srcFor } = service;
export function getHeaders(request: BundleRequest) {
  return request.headers;
}

interface OverloadedResponse<Bytes = string | Uint8Array> extends Omit<BundleResponse, 'end'> {
  end(callback?: () => void): void;
  end(body: Bytes, callback?: () => void): void;
}
declare const http2: OverloadedResponse;
const versions: string = service.config.versions.coreJS;
const builderVersion: string = service.config.versions.builder;

async function run(): Promise<void> {
  const report = (id: string, error: unknown) => console.error(id, error);
  createContainerService({ scope: [] }, report) satisfies typeof service;
  createBuildPlan(service.config, () => {}) satisfies typeof service.plan;
  createServiceWithPlanner({ scope: [] }, createBuildPlan, report) satisfies Promise<typeof service>;
  const versioned: typeof service = await createServiceWithPlanner(
    { scope: ['es.array.at'] },
    async (config, warn) => createBuildPlan(config, warn),
  );
  service.start({ beforeBuckets: async () => 42 });
  // @ts-expect-error The hook must be callable.
  service.start({ beforeBuckets: Promise.resolve() });
  const { ready, warmed } = versioned.start({ beforeBuckets: () => service.start().ready, signal: { aborted: false } });
  ready satisfies Promise<boolean>;
  warmed satisfies Promise<{ built: string[], failed: string[] }>;
  const builtBaseline: boolean = await ready;
  const { built, failed }: { built: string[], failed: string[] } = await warmed;
  const bytes = await (service.bundles.get(id, 'identity') satisfies Promise<Uint8Array | null>);
  if (bytes) {
    new Response(bytes);
    new Blob([bytes, bytes.subarray(1)]);
    new Response(bytes.subarray(1));
  }
  const list: readonly string[] | null = await (service.bundles.modules(id) satisfies Promise<readonly string[] | null>);
  const cached: boolean = await (service.bundles.has(id) satisfies Promise<boolean>);
  console.log(builtBaseline, built.length, failed.length, bytes?.length, list?.length, cached, floor, threshold, engine, share, chosen, versions, url);
  const response: BundleResponse = {
    statusCode: 200,
    getHeader() { return undefined; },
    setHeader() { /* discard headers */ },
    end(body) { if (body) new Response(body); },
  };
  response.end();
  response.end(bytes ?? undefined);
  const bundleResponse: Parameters<typeof service.serve>[1] = http2;
  const scriptResponse: Parameters<typeof service.serveScript>[1] = http2;
  bundleResponse.end();
  scriptResponse.end();
  service.serve({ headers: incoming }, http2, id) satisfies Promise<void>;
  service.serveScript({ headers: incoming }, http2) satisfies Promise<void>;
  // @ts-expect-error Content-Length can be a number.
  service.serveScript({ headers }, { ...response, setHeader(name: string, value: string) {} });
  const requiresBody = { ...response, end(body: NonNullable<typeof bytes>) { return body.byteLength; } };
  // @ts-expect-error An adapter must be able to send an empty response.
  const invalid: BundleResponse = requiresBody;
  // @ts-expect-error HEAD and 304 must be able to end without a body.
  service.serve({ headers }, requiresBody, id);
  type BufferOnly = NonNullable<typeof bytes> & { readUInt8(offset: number): number };
  // @ts-expect-error The service can pass plain Uint8Array bytes.
  const bufferOnly: BundleResponse = { ...response, end(body?: BufferOnly) { body?.readUInt8(0); } };
  const narrow: OverloadedResponse<BufferOnly> = http2;
  // @ts-expect-error Bundle URLs can return plain Uint8Array bytes.
  service.serve({ headers }, narrow, id);
  // @ts-expect-error Fixed URLs can return plain Uint8Array bytes too.
  service.serveScript({ headers }, narrow);
  // @ts-expect-error The adapter must also read Vary.
  service.serveScript({ headers }, { ...response, getHeader(name: 'etag') { return name; } });
  // @ts-expect-error The service can remove framing headers as well.
  service.serve({ headers }, { ...response, removeHeader(name: 'content-encoding') {} }, id);
  const generation: string = service.bundles.generation;
  console.log(generation);
  for (const encoding of service.bundles.encodings) console.log(service.config.compression[encoding]);
  service.bundles.encodings.includes(String(headers['accept-encoding'][0]));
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
