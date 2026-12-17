# Designing a differential family

## Choose the inputs

- Add a family that spans the shapes affected by the change. Keep its declaration with the other generators before `generate()`. Append its registration at the end of `generate()`, even for extensions of existing families. Inserting rows earlier shifts chunk prefixes and invalidates shared-realm evaluations throughout the tail.
- For statics, globals and proxies, follow [the provider's spelling limits](../../../packages/core-js-polyfill-provider/AGENTS.md#statics-and-globals-realistic-spellings-only). Do not build a family around accepted limits.
- Vary an axis only where the implementation branches on it. Before dropping an axis, reproduce the original regression without that axis.
- For four or more axes, cover every combination of any three, rotating the rest. Name additional cells needed to reach otherwise uncovered code. See `generateDestructureMatrix`.
- Check that native execution on every supported Node reaches the behavior in question. Newer builtins may be absent on the oldest Node.

## Choose the observation

- Export the result and an effect log. Observe values, named keys or types. Count keys only on objects created by the snippet. A count on a shared receiver measures previous snippets too.
- Importing a static can decorate a shared ponyfill constructor. If testing whether the constructor entry suffices on its own, use `isolated: true` so each full and stripped evaluation gets a fresh worker. Otherwise a shared-realm snippet reading a substituted constructor's static must itself touch that static in setup (for example `void Map.groupBy`).
- For a wrong rewrite, check each emitter's full-environment result independently, including effects and evaluation counts.
- For a missing injection or a wrong proxy root, require `strip: true` independently of the emitted imports. Both emitters can miss the same import and still agree with native in a full realm. Respect the pairing rules in `strip-manifest.mjs`.
- Cover every applicable host. If some patterns may legitimately decline, give the others separate rows where none can decline. A supported spelling both emitters leave native is a product gap. Record the affected hosts and reason in `skipHosts` so removing a skip can reproduce it.
- A generic fallback can behave correctly even in a stripped realm. To expose wrong narrowing, make the correct and plausible incorrect answers different types. Check a loss of precision separately.
- After editing the corpus, inspect the checked count in `global-stripped`. Arming depends on the raw snippet diverging from native after stripping. A prelude expression alone does not disarm it.
