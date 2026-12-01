// Both the explicit pure import and its literal fallback are local. Their groupBy read requires no global Map modules.
import C from '@core-js/pure/actual/map/constructor';
const {
  groupBy
} = C ?? {
  groupBy: null
};
export const result = groupBy?.([], String);