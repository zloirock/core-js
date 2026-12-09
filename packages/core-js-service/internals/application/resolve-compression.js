import { isAnyArrayBuffer } from 'node:util/types';
import { constants as zlib } from 'node:zlib';
import { ENCODING_PREFERENCE } from '../../config.js';

const COMMON_OPTIONS = ['chunkSize', 'dictionary', 'finishFlush', 'flush', 'info', 'maxOutputLength', 'rejectGarbageAfterEnd'];
const CODEC_OPTIONS = {
  gzip: [...COMMON_OPTIONS, 'level', 'memLevel', 'strategy', 'windowBits'],
  br: [...COMMON_OPTIONS, 'params'],
};

function snapshotOptions(encoding, settings) {
  // zlib reads named properties, including getters inherited from an options class.
  const names = new Set([...Object.keys(settings), ...CODEC_OPTIONS[encoding]]);
  names.delete('toJSON');
  const options = Object.fromEntries([...names]
    .filter(name => name in settings)
    .map(name => [name, settings[name]]));

  const finish = encoding === 'gzip' ? 'Z_FINISH' : 'BROTLI_OPERATION_FINISH';
  if (options.finishFlush !== undefined && options.finishFlush !== zlib[finish]) {
    throw new TypeError(`[core-js] \`compression.${ encoding }.finishFlush\` must be ${ finish } to produce a complete stream`);
  }
  if (encoding === 'br' && options.flush === zlib.BROTLI_OPERATION_EMIT_METADATA) {
    throw new TypeError('[core-js] `compression.br.flush` cannot use BROTLI_OPERATION_EMIT_METADATA for script data');
  }

  if (encoding === 'br' && options.params) {
    options.params = Object.freeze({ ...options.params });
    // Node interprets parameter keys as numbers, including spellings such as "06".
    if (Object.entries(options.params).some(([key, value]) => Number(key) === zlib.BROTLI_PARAM_LARGE_WINDOW && value)) {
      throw new TypeError('[core-js] `compression.br.params` must disable BROTLI_PARAM_LARGE_WINDOW for HTTP br');
    }
  }

  const { dictionary } = options;
  let view;
  if (ArrayBuffer.isView(dictionary)) view = new Uint8Array(dictionary.buffer, dictionary.byteOffset, dictionary.byteLength);
  else if (isAnyArrayBuffer(dictionary)) view = new Uint8Array(dictionary);
  if (encoding === 'br' && dictionary !== undefined && view?.byteLength !== 0) {
    throw new TypeError('[core-js] `compression.br.dictionary` must be empty or omitted for HTTP br');
  }
  if (view) {
    const dictionaryBytes = view.slice();
    // The public config exposes the options. Keep the dictionary used by the plan private.
    Object.defineProperty(options, 'dictionary', { get: () => dictionaryBytes.slice() });
  }
  return Object.freeze(options);
}

export default function resolveCompression(option) {
  if (option === null || typeof option != 'object' || Array.isArray(option)) {
    throw new TypeError('[core-js] `compression` has to be an object of encodings');
  }

  const resolved = {};

  for (const [encoding, settings] of Object.entries(option)) {
    if (!ENCODING_PREFERENCE.includes(encoding)) {
      throw new TypeError(`[core-js] \`compression.${ encoding }\` is not an encoding this serves, `
        + `expected one of ${ ENCODING_PREFERENCE.join(', ') }`);
    }

    const areSettingsAllowed = encoding !== 'identity'
      && settings !== null && typeof settings == 'object' && !Array.isArray(settings);

    if (typeof settings != 'boolean' && !areSettingsAllowed) {
      throw new TypeError(`[core-js] \`compression.${ encoding }\` has to be ${
        encoding === 'identity' ? 'a boolean' : 'a boolean or zlib options' }`);
    }

    if (settings !== false) resolved[encoding] = settings === true ? Object.freeze({}) : snapshotOptions(encoding, settings);
  }

  if (!Object.keys(resolved).length) {
    throw new TypeError('[core-js] `compression` has to leave at least one encoding enabled');
  }

  return Object.freeze(resolved);
}
