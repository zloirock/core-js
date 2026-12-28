# Destructuring and callers

## Patterns

- Cover declarations, assignments, parameters, loop heads and call results, including renames and nested object and positional patterns. Extracted methods stay unbound.
- Extend pure pattern extraction across rest, effectful keys or getters only when the existing plan handles the combination at negligible cost.
- Preserve the assignment result, object rest exclusions, capture and initialization order. A skipped extraction leaves sibling reads eligible.
- Distinguish an omitted argument, a supplied object and a missing property. Apply each default only at its own level for `undefined`, including explicit `undefined`. Keep user defaults.
- Separate writes to member targets from reads in keys and initializers. A catch binding alone proves no constructor.

## Planning and emission

The provider plans extraction and classifies pattern contexts in `detect-usage/destructure.js`, `detect-usage/destructure-plan.js` and `destructure-host-shape.js`. Bindings apply `planMinifierSequenceSplit`.

- Check runtime effect logs for receiver, key and write order. Keep sequence prefixes before extracted writes (`dropDeadSequenceElements`) and effectful initializers before bindings (`residualInitRunsEffects`).
- Decide whether to read a consumed initializer from the original source and first key. If the pattern disappears, read before the first extracted binding. Do not repeat effects already performed by a remaining pattern, temporary or mirror.
- Object rest on a known constructor uses its whole index when this build supplies it (`constructorRestIndex`).
- Put a parameter's global or static polyfill in the receiver default. Never add a property default to supply a polyfill.
- Dispatch instance methods on the supplied receiver only if parameter timing, scope and TDZ survive (`planParameterInstanceExtraction`).
- Other extractions into the body require all callers known (`qualifiesForParamBodyExtract`), except where mixed directives separate a static default from the argument (`planRetainedDefaultCapture`), or where a static method can have callers the file does not spell and its parameter selects by the identity of the argument (`parameterArgumentDestructureMeta`).
- Mirroring requires known keys. Keep patterns native for an unknown computed key, or for repeated keys under an instance claim. A slot default is not an extraction. Use shared default renderers and apply flat read rules at each level.
- The plan anchors residual patterns and selects writable targets (`memberTargetTakesExtraction`, `spelledWriteSlot`). Inspect actual lowering for each new residual. Empty trailing patterns can lose bindings or throws (`arrayWrapperResidualTrailingShed`).

## Calls and writes

- Follow returned arguments and containers through `callPairing` and `calleeYieldedContainer`. Reject returned parameters rebound or written through.
- Identify local object methods and own class statics by receiver binding and key across whole-value aliases. A replaced static invalidates that identification.
- Caller lists stay open for escaped owners, unaccounted reads and references bypassing the binding (`classReachesItselfUnnamed`, `classStaticsHandedOut`).
- Track writes by declaration and scope. Follow aliases and returned containers consistently for reads, writes and escapes. An unresolved key on a replaced constructor needs the whole family.
- Count a key as covered only if both detection and write analysis identify it. Global import analysis can follow more paths than pure substitution.
- Require a slot unaffected by defaults or spread (`certainPairedSlotValue`), a completed initializer (`varInitDominatesUsage`) or a reaching write resolved in its own scope (`writeReadsBlockShadow`, `writeScopeAt`).

## Destructuring boundaries

- Partial assignments after a throw can differ from native. Positional extraction reads the claimed value after iteration.
- In pure, an instance method beside object rest can stay native as in this [catch pattern](../../../tests/transpiler-fixtures/usage-pure/audit-catch-with-rest/input.mjs). Preserve [nested statics beside realm rest](../../../tests/transpiler-fixtures/usage-pure/computed-nested-static-beside-realm-rest/input.mjs) and independent default reads.
- Pure keeps literal wrappers and iteration native by default. Preserve global substitution, independent instance reads, direct realm patterns and indirect call fallbacks (`destructureRetainsLiteralWrapper`, `stampLeavesReadBack`).
- In pure, when a nested pattern selects one known static method and reads one supported instance property, supply the method if only other types need that property polyfilled. In declarations also polyfill the function property on the supplied method when needed.
- In pure, keep array patterns native after a visible `Array.prototype[Symbol.iterator]` replacement. Keep rest native after a computed exclusion before a nested binding.
- Allow changed order or a native read only where code and fixture document it for computed or effectful keys, getters on claimed slots, or rest or defaults under a selection. Emitter disagreement still counts as a shared defect.
