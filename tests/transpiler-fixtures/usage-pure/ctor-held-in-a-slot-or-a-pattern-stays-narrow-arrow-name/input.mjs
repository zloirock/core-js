// The arrow receives WeakSet as an identifier parameter and reads its name. The constructor uses its whole
// pure entry.
use(((C) => C.name)(WeakSet));
