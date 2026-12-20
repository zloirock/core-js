# Walk limits and caches

- Avoid repeated walks at each level of an alias or selection. Key per-node answers by every input (`canonAnswerTable`). Reuse only within a read-only traversal or synchronous question (`withCanonQuestion`), never across a pure rewrite or re-entry.
- Scope guard caches to one presence test. Nested tests and `presenceReadServed` have separate scopes. During write analysis share `guardedKeyAnswer` only within one computed key.
- Never cache a cycle cutoff as a context-free answer (`cycleGuardHas`). Follow `guardedCanonAnswer` and `decidedGuards` for context-dependent reuse.
- Stop resolving aliases beyond `withinAliasWalkBudget` and following writes for a read beyond `writesPastCeiling`.
- At `MAX_UNION_SOURCES`, keep the candidates found for guards and imports. Their count cannot prove completeness.
- The write analysis still visits every write. Answer per-read questions once per binding or value set (`valueSetAnswers`).
