import { isNativeError } from 'node:util/types';
import { workerData } from 'node:worker_threads';

// These isolated cases need the standard brand check even on Node 22. Only native source
// and its print-through opt into the full reference realm. The stripped reference and both
// plugin outputs must still load their own implementation.
export const nativeErrorBrandImport = 'isError' in Error ? '' : `import ${ JSON.stringify(import.meta.url) };\n`;
if (nativeErrorBrandImport && workerData?.nativeAlias === true && workerData.strip === false) {
  Object.defineProperty(Error, 'isError', { value: isNativeError, configurable: true, writable: true });
}
