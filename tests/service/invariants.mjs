import { deepStrictEqual } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const constants = await readFile(new URL('../../packages/core-js-service/config.js', import.meta.url), 'utf8');
const environment = constants.matchAll(/from '(?<module>node:[\w/]+)'/g).map(({ groups }) => groups.module).toArray();

deepStrictEqual(environment, [], `layers-1 #1: config.js reaches for ${ environment.join(', ') }`);
