import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _WeakSet from "@core-js/pure/actual/weak-set";
// The arrow receives WeakSet as an identifier parameter and reads its name. The constructor uses its whole
// pure entry.
use((C => _nameMaybeFunction(C))(_WeakSet));