# Scope and value flow

## Bindings and wrappers

- Use `helpers/ast-patterns.js` for hop descriptors, invocation pairing, evaluation order, module format, require sources (`requireCallSource`) and imported names (`importBindingView`).
- Peel wrappers before testing nodes, climbing or comparing identity (`unwrapRuntimeExpr`, `peelTransparentExprAncestorPath`, `stepOverChainWrappers`). Treat Babel's `extra.parenthesized` like explicit parentheses. Keep sequence effects when using `unwrapExpressionChain`.
- Cross keys, decorators, fields, parameters, catch bindings and bodies with `useRegionFrames`. Keep source offsets in Babel clones and frame stamps in ESTree clones.
- Look up bindings from the read in the requested scope (`lookupReadPath`). Pass `read` through every adapter. For hoisted vars use `hoistedDeclarationInScope` or `hoistedBindingVisibleInScope`.
- Share `resolveModuleFormat` across strictness, Annex B, call boundaries, imports and escapes. Check script exports with `programTopLevelIsRealm`. Analysis treats top-level `this` as the realm (`isTopLevelThisContext`).

## Local value flow

- Follow parameters, local calls and returns, known callback callers, branches, loops, closures and reassignments. Distinguish captured values from later reads.
- Track fields and elements through aliases, copies and ordinary array mutations. Replacing a copied slot leaves the original intact. Mutating a shared element affects both. Preserve unrelated type facts.
- Cover construction, instance, static and private fields, getters, methods, inheritance, `this` and `super`. Distinguish own from inherited writes and method presence from invocation. Check [static limits](statics-and-selections.md#entry-choice) for constructors in fields.
- Do not require exact inference of effects through arbitrary chains of methods, accessors or `super`. A tracked write with an unknown result still invalidates facts that depend on the old value.

## Reads and writes

- Share value identity with type resolution (`detect-usage/resolve.js`). Track writes and escapes in `detect-usage/mutations.js`.
- Allow rereading unbound names, including erased TS declarations, unless a local write or accessor could change the value.
- Assume initialization for deferred body and default reads (`initializerMayRunBeforeUsage`). Before removing a string key, prove initialization precedes invocation (`resolveStringKey`, `initializerReachesRead`, `requireInitialized`). Preserve early throws and hoisted `undefined`.
- No special analysis is required for an artificial jump straight into a later `case` that bypasses a key declaration in an earlier clause of the same `switch`. Preserve ordinary fallthrough, discriminant evaluation and early reads elsewhere, including calls and cyclic imports.
- Check execution order with `writeOutrunsUse`.
