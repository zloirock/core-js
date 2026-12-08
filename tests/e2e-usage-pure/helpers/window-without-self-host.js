import { withTemporaryProperty } from '../../helpers/restore-property.cjs';

// the host a `self` ponyfill exists for: a realm exposing `window` and no `self` of its own. Node
// has neither and a browser has both, so no environment this suite runs in IS that host - it is
// built around the read and taken down again. The write lives here rather than beside the reads it
// serves so a `window` write does not route later or callable reads onto the mutated-slot channel
// (`window` is exactly the name the runs under test navigate)
export function withWindowWithoutSelf(read) {
  const built = globalThis.window === undefined;
  if (built) globalThis.window = globalThis;
  try {
    return read();
  } finally {
    if (built) delete globalThis.window;
  }
}

// ... and the same reason serves a run that DELETES: the slot the operator names has to exist for
// the navigation below it to answer, and writing it beside the delete would route the run through
// the mutated-slot channel instead of the landing under test
export function withRealmSlot(name, value, read) {
  return withTemporaryProperty(globalThis, name, value, read);
}

// ... and a realm with a `self` of its own, for a read that navigates it as written: Node has none,
// a browser does, so it is built only where missing - here too, so the file reading it stays free of
// a `self` write and of any handout that names the slot. the probe reads through a join-built key: a
// plain read ahead of every write of the slot takes the pure `self`, which is never missing
export function withRealmSelf(read) {
  const built = globalThis[['se', 'lf'].join('')] === undefined;
  if (built) globalThis.self = globalThis;
  try {
    return read();
  } finally {
    if (built) delete globalThis.self;
  }
}
