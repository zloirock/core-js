# Statics and global writes

## Supported uses

- Recognize unshadowed constructors, functions, namespaces and properties in calls, construction, reads, arguments, returns and exports. Resolve dotted, string, constant computed and supported symbol keys. A matching parameter, import or property name alone does not identify a builtin.
- Follow local aliases, namespace objects, assignments, stored methods, direct local returns and known object or array slots. An unchanged slot still needs its builtin method.
- Beyond known slots, extend tracking through arbitrary factories or nested containers only when existing logic handles the combination at negligible cost.
- A [slot replacement](../../../tests/transpiler-fixtures/usage-pure/aliased-container-slot-replacement/input.mjs) affects later reads through every alias. Preserve earlier captures. An opaque call cannot prove a slot unchanged.
- For tests using `typeof`, `in`, truthiness, conditionals, `&&`, `||` or `??`, check availability on the exact owner in this build. Keep test effects. A prototype member proves no static.
- For [inherited statics](../../../tests/transpiler-fixtures/usage-pure/class-static-chain-super/input.mjs), honor overrides and the receiver through the class name, `super`, static `this` and borrowing. A subclass factory must still construct the right class.
- **Deferred in global.** Do not infer globals from property names alone on arbitrary imports. Cover recognized imports and proven aliases.

## Entry choice

- Widening `mode` must preserve imports except where it settles a [selection](#selections). Use the stable layer for receiver requirements (`staticEntryNeedsReceiver`).
- In pure, `*/constructor` and `reflect/namespace` lack own statics. Use the full index for a [known escape](../../../tests/transpiler-fixtures/usage-pure/ctor-entry-answers-once-per-name-escape-with-no-guard/input.mjs), an unnamed mutated member or a static left to a substituted constructor, even through stored values.
- In pure, use the full index for a thrown `Promise` or `Reflect` when existing entry selection suffices. Do not add tracking through catch bindings. For a thrown `Math` or `JSON`, a method read only through the catch binding can lack its polyfill. Direct reads and ordinary exports keep their guarantees.
- **Limit in pure.** [Escape analysis](../detect-usage/mutations.js) (`escapedCtorReferencesReducer`) can miss a static read through `await`, an instance field or an opaque literal's `this`. Only that untracked read risks a missing method. Ordinary returns and known literal slots remain covered.
- Count exported writes, bare scripts and realm stores as escapes. Passing a value only to a known builtin does not imply escape (`builtinCallee`, `callPairing`). Returning an instance or prototype implies no method use.
- Global covers an opaque native owner (`NATIVE_STATIC_OWNERS`) with its global patch and own statics, excluding unrelated prototype methods. Keep the whole entry for replaced globals. Without a global module, only an unnamed static read needs all own statics (`readsUnnamedStatic`).
- Detection and write tracking must agree on aliases, written slots and container types (`containerSlotRecordWritten`, `CENSUS_CONTAINER_TYPES`). Count the whole container as escaping when pairing cannot index it.
- A named own static needs its own entry or mirror. Neither an instance helper nor a sibling import suffices. Apply the destructuring plan's anchor, mirror and write checks even when the import exists.
- Read [excluded statics](../../../tests/transpiler-fixtures/usage-pure/excluded-static-reads-the-ponyfill-as-a-missing-method/input.mjs) on the constructor ponyfill even without a native constructor. The narrow entry lacks the method. If the constructor escapes, use its full namespace, which carries the method.

### Inheritance

- In global, resolve named reads, patterns and membership against the captured base and key (`resolveStaticInheritedMember`).
- Keep family coverage for escapes, unknown keys and unresolved own slots. A closed subclass alone needs none. A known builtin call need not expose the subclass (`inheritedCallPreserves`).
- In pure, keep inherited reads supplied by the captured namespace (`inheritedStaticCarried`). For a missing builtin static, a borrowed read through a function can use the ponyfill even if that class supplies `undefined`.

## Reads and writes

Track direct and aliased writes, guarded shims, `Object.defineProperty`, local installers, prototype changes, deletion and restoration in `finally`. A namespace copy does not track later writes.

- For a replaced global, supply the polyfill until the write executes. Afterwards read the live value, including stored `undefined`, even on a later call or loop iteration (`readRunsBeforeWrites`, `repeatedGlobalWriter`).
- Call own and inherited methods with the replacement constructor as receiver. A missing method follows normal call semantics.
- Do not infer a user write from presence or callability. In pure, compare the slot to its original value if the write cannot be tracked. Accessors on broken builtins are outside this guarantee.
- **Limit in pure.** [Call pairing](../helpers/ast-patterns.js) (`callPairing`) can miss patches through implicit `this` in unknown method bodies.
- Keep known local calls, [installer arguments](../../../tests/transpiler-fixtures/usage-pure/computed-global-constructor-as-an-installer-argument/input.mjs) and [explicit receivers](../detect-usage/mutations.js) (`recordInvokedReceiver`).
- A catch parameter or opaque host alone proves no static.
- For a prototype patch under an unknown key, keep the pure constructor so the write reaches its instances.
- Consider a prototype change only if its setter key appears and the change can precede this read (`spellsMemberKey`, `noReassignmentReachesUsage`).

### Availability tests

- Treat a read as guaranteed only on every target, by pure substitution, a native owner or entry availability. `isEntryAvailable` checks version and mode independently of targets and filters.
- Exclude disabled reads and potentially written slots from that guarantee. In pure allow reads proven to precede every write or whose writes cannot run (`isMutatedStaticSlot`, `slotReadPrecedesItsWrites`).
- Carry guaranteed values even into copies back to the same global. Supply the polyfill before a patch guarded by such a read (`readFeedsOwnSlotWrite`).
- Ignore unreachable patches (`settleCensusWrites`). Runtime guards and reads a patch could reach must see the user's value (`readDecidesWrite`). Cover implicit reads in logical instance assignments (`logicalSlotPatchHost`).
- For a [guarded shim](../../../tests/transpiler-fixtures/usage-pure/audit-thirdparty-shim-patterns/input.mjs) on missing `Array.from`, global installs first. Pure keeps the native owner and the shim runs. A substituted Promise can already carry its method.

## Selections

- Keep all arms in write analysis. Dead arms and defaults contribute no uses, keys, guards or executed writes (`decidedSelection`, `defaultDroppedAsDead`, `writeNeverRuns`).
- Resolve a known live arm as written alone (`decidedSelectionValue`, `decidedReceiverSpelling`). Pure folds expressions after rendering, keeping required values and effects. Drop statements or sequence elements left with no work (`foldWalkReach`, `foldedOperandNeedsValue`, `renderPerformsNothing`).
- **Known key, varying owner.** Cover the builtin and preserve the user's method even on extraction. Preserve the receiver on calls. In pure guard native owners by identity, including stored, destructured and container choices (`guardableSelectionArms`). Leave call results, logical OR assignments and membership tests native on this path.
- **Varying static key.** Global covers every reachable name needing a polyfill. Pure keeps the lookup dynamic even on a substituted constructor.
- **Limit in pure.** When the left operand of `??` or `||` aliases a native constructor or null, [branch resolution](../detect-usage/destructure.js) (`flattenFallbackBranches`) can leave its method native.
- Keep [direct nullable selections](../../../tests/transpiler-fixtures/usage-pure/selected-static-optional/input.mjs) covered. [Global covers both operands](../../../tests/transpiler-fixtures/usage-global/member-off-an-or-whose-left-a-write-may-empty-reads-both-operands/input.mjs).
