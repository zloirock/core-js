# Receiver types

## Coverage and precision

- Infer from literals, construction, calls, [builtin returns](../../core-js-compat/src/known-built-in-return-types.mjs) and [local value flow](scope-and-values.md#local-value-flow). Keep possible families for unknown or mixed receivers. Exclude only proven mismatches.
- Global needs each remaining family's modules. Pure helpers must handle possible builtins and preserve user methods. An instance helper cannot supply a static.
- Narrow on `typeof`, `instanceof`, `Array.isArray`, null and undefined checks, discriminants and early returns or throws. Invalidate facts on relevant writes or shadowing.
- Use TS and supported Babel Flow assertions, annotations on parameters, locals, fields and returns, aliases, objects, interfaces, functions, classes and type parameters.
- Separate type and value scopes. Account for runtime enums and namespaces, erased ambient declarations and type-only imports. Only [used annotations](../detect-usage/visitors.js) contribute global candidates.
- Track arrays, readonly forms, named and optional tuple elements, unions, indexed access, patterns, properties, promises and awaited results.
- Honor `Partial`, `Required`, `Readonly`, `Pick`, `Omit` and `Awaited`. When unwrapping an optional member or element, preserve its optionality. Include every reachable fallback family, even a different one, for both `??` and `||`.
- Preserve working generics, mapped and conditional types, `infer`, overload selection, type queries and local call inference. Neither full parity with `tsc` within a file nor whole-program type checking is required.
- Widen incorrect results without losing correct narrow answers elsewhere. Check [type accuracy](../../../tests/polyfill-provider/agents/type-model-corpus.md) independently of execution. Cover JS after type erasure.

## Resolution

- Both methods use `resolve-node-type/`, shared union folding (`foldUnionTypes`) and the decision adapter for build decisions.
- Resolve guards in the test scope. Narrow only in proven branches (`guardProves`). Read declarations and assertions along the path (`typeofSource`, `findNameAnnotation`).
- In `structural-key.js`, equality proves identity. Inequality proves nothing.
- TS 7.1 parameter annotations cannot see declarations inside the function body, even functions (`signatureTypeScope`).
- Only Babel parses Flow. Test Flow branches in both usage methods.
