// `unit.mjs` imports this first: every realm evaluation of the suites below goes through one memo
import { enableRealmMemo } from '../transpiler-differential/realm-memo.mjs';

export const realmMemo = enableRealmMemo();
