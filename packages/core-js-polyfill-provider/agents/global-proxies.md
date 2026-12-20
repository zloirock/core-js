# Global proxies

Treat `globalThis`, `self` and `window` as one realm, including aliases and chains. A nested `window` holding a different object is outside the model. Navigation belongs to `detect-usage/proxy-navigation.js`.

## Identify the receiver

- Check entry availability (`navHasUnresolvableProxyHop`), binding and shadowing (`proxyGlobalRootName`), and whether this build can name the realm (`realmRootIsSpellable`) separately.
- Require a known, configured builtin name at the leaf (`isKnownStaticGlobal`). Fill a realm slot only for a global this build supplies (`realmLevelNamesCtor`).
- Resolve dotted and computed steps alike (`realmHopKeyName`, `foldableRealmHop`). Collapse through the deepest supported step (`proxyRunLandingPure`, `landRunOnDeepestBackedSpan`).

## Preserve evaluation

- Honor host absence in `typeof`, conditional, logical and optional access. Keep guards where absence is observable (`chainSealsAShortCircuit`, `mutationGuardKeepingHop`, `storedValueConsumedAbove`).
- Evaluate the root prefix before the guard, live keys and arguments after it. Preserve optional checks on uncertain receivers and carry retained guards to the leaf.
- In pure, keep effectful navigation keys, their reads, guards and independent uses in place. Shared key folding, write tracking and static or instance leaf handling still apply.
- Replay sequence prefixes and stores at their original positions. Only plain assignment passes its right-hand value through a step. Evaluate calls, getters and stores once even if the pattern disappears.
- Preserve member references for sealed calls and tags. In a deleted chain only keys and call arguments need reads (`deleteHostAboveChain`).
- Keep reads of realm members targeted by patterns or for-of heads native. They are not self-copies.

## Accepted differences

- A collapsed `window` path can yield `undefined` or a bare selection can take the fallback where native throws. The same allowance covers writes and updates. Never drop a write guard.
- A supported left operand of `??` or `||` denotes the realm. Caller defaults can retain an always-defined literal.
- One pass need not finish collapsing a chain. `pre` and `pre+post` can differ. A later pass can change a retained read while preserving behavior.
