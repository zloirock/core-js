import './launcher-retry.mjs';
import { start } from './helpers.mjs';

// `test-e2e-usage-pure-karma` builds exactly these bundles: a leg added here is named there too
for (const files of [
  ['tests/bundles/e2e-usage-pure-babel'],
  // the unplugin pre+post e2e legs, one per engine (the `-pre` / `-post` legs stay
  // node-only to bound browser time)
  ['tests/bundles/e2e-usage-pure-unplugin-pre-post'],
]) await start(files);
