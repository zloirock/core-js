// Independent instance reads across sibling parameter patterns retain their method getter order
// after positional capture while still narrowing the array literals to `_atMaybeArray` / `_flatMaybeArray`.
import { restoreProperty } from '../../../helpers/restore-property.cjs';
const priorAt = Object.getOwnPropertyDescriptor(Array.prototype, 'at');
const priorFlat = Object.getOwnPropertyDescriptor(Array.prototype, 'flat');
const events = [];
function ownAt() { return 'at'; }
function ownFlat() { return 'flat'; }
restoreProperty(Array.prototype, 'at', {
  configurable: true,
  get() { events.push('at'); return ownAt; },
});
restoreProperty(Array.prototype, 'flat', {
  configurable: true,
  get() { events.push('flat'); return ownFlat; },
});
export let result;
try {
  result = (([{ at }, { flat }]) => [at, flat])([[1], [[2]]]);
} finally {
  restoreProperty(Array.prototype, 'at', priorAt);
  restoreProperty(Array.prototype, 'flat', priorFlat);
}
