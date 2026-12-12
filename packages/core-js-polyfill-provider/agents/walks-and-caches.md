# Answer caches and walk ceilings

Rules of `@core-js/polyfill-provider` for the cost of an analysis; the rest is in the package's `AGENTS.md`.

- A question asked at every level of a selection or alias chain must not re-walk the chain at each level: per-node answers live in `canonAnswerTable`, keyed by every input the walk reads, within one read-only traversal or one synchronous question (`withCanonQuestion`), never across a pure rewrite or a re-entry. A presence test can reuse guarded key answers within that test. Nested tests and the static receiver read (`presenceReadServed`) each have their own scope. During the mutation census, share answers only within one computed key (`guardedKeyAnswer`), never between writes.
- A walk that cut a cycle keeps no context-free answer (`cycleGuardHas`); what a guarded variant may keep is the contract of `guardedCanonAnswer`, and what a settling guard keeps is that of `decidedGuards`.
- An alias chain past the ceiling names nothing (`withinAliasWalkBudget`).
- A binding written past the write ceiling is not followed through its writes: an analysis that walks them for a read asks `writesPastCeiling` first; a union of alias values follows at most its ceiling of hop sources (`MAX_UNION_SOURCES`) and keeps what they named - its readers add guard arms and imports per value, deciding nothing by their count.
- The census keeps following every write, so a question it asks at every read of a binding is answered once - per value set (`valueSetAnswers`) or per binding - and never re-walks what the binding holds per read.
