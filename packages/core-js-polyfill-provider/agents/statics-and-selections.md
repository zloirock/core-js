# Constructor entries, statics and global writes

Apply the input model and spelling limits in the provider's [AGENTS.md](../AGENTS.md). Both bindings must make the same decisions.

## Entry choice

- Widening `mode` must not lose imports except from a selection the build can now decide. Use the stable entry layer for receiver requirements (`staticEntryNeedsReceiver`).
- In pure the narrow entry (`*/constructor`, or `reflect/namespace`) has no own statics. Use the index for an escape, an unnameable mutated member or a static read left to a possibly substituted constructor, including later reads through stored values.
- Count handouts to unseen code through `escapedCtorReferencesReducer`, including exported writes, bare scripts and realm stores. Known builtin arguments alone do not escape (`builtinCallee`, `callPairing`). Returning an instance or prototype alone implies no method usage.
- In global mode, an opaque owner extended in place (`NATIVE_STATIC_OWNERS`) needs its global patch and own static entries, without unrelated prototype methods. A replacement keeps its whole entry. Where no global module exists, only a static read the claims cannot name pulls the union of own statics (`readsUnnamedStatic`).
- Keep aliases and written containers consistent between claims and the census (`containerSlotRecordWritten`). Walk the same containers (`CENSUS_CONTAINER_TYPES`) and hand out the whole container when pairing cannot index it.
- A named own static needs its own entry or mirror. An instance ponyfill or a sibling import decorating a shared constructor cannot prove coverage. Import choice alone never licenses a residual rewrite. Respect the destructure plan's anchor, mirror and mutation checks.
- Excluded statics are methods missing from the constructor ponyfill. Read them through the narrow ponyfill entry even on targets without the native constructor. The escaping namespace must carry them too.
- Resolve named inherited reads against the captured base and key in global mode, including patterns and membership tests (`resolveStaticInheritedMember`). A closed subclass alone does not require the family. Preserve family coverage for opaque handouts, unknown keys and unresolved own slots. An accounted builtin call with the subclass need not escape (`inheritedCallPreserves`). Pure retains inherited reads covered by the captured namespace entry itself (`inheritedStaticCarried`).

## Reads and writes

- A served read must work on every target through pure substitution, entry availability in the configured version and mode regardless of targets and filters (`isEntryAvailable`) or a native static owner. Opted-out reads are unserved. A potentially written slot is unserved except in pure before every write or when the build rules out the writes (`isMutatedStaticSlot`, `slotReadPrecedesItsWrites`).
- A served read takes the polyfill wherever the value goes, including a copy back to the global's own slot. A read detecting a self-guarded patch gets the polyfill ahead of that patch (`readFeedsOwnSlotWrite`).
- A patch the build never runs counts as no write (`settleCensusWrites`). A read after a patch that may run uses the user's value, as does a guard the build leaves to runtime (`readDecidesWrite`).
- Serve the implicit read of a logical instance fallback assignment like an explicit read (`logicalSlotPatchHost`).
- In a loop or callable frame, use the ponyfill until the write executes, then read the live slot, including stored `undefined` (`readRunsBeforeWrites`, `repeatedGlobalWriter`). Call an own or inherited method with the replacement constructor as receiver. An absent method follows ordinary call semantics.
- A pure guard must distinguish a user write from a broken builtin already present on a target. Presence and callability cannot prove a write. If the write cannot be tracked, compare the slot to its original value. Accessors on broken builtins are outside this guarantee.

## Selections

- For both methods, dead operands and defaults provide no claims, keys, guards or executing writes (`decidedSelection`, `defaultDroppedAsDead`, `writeNeverRuns`). Keep all arms in the mutation census that feeds those decisions.
- Resolve the live operand as if written alone (`decidedSelectionValue`, `decidedReceiverSpelling`). Pure folds expressions after rendering claims, preserving required values and effects (`foldWalkReach`, `foldedOperandNeedsValue`, `renderPerformsNothing`). Fold expressions, not whole statements. Remove statements and sequence elements left with no work by the render.
- For an undecided constructor selection with a known key, guard the captured value by identity for native static owners (`guardableSelectionArms`), including stored, destructured and container selections. Pure leaves unknown runtime keys, call results, logical OR assignments and membership tests native.
