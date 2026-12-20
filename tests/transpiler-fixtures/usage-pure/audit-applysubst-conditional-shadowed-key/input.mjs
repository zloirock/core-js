// Conditional type uses outer `K` as the substituted parameter while the inner mapped type
// shadows `K` (`[K in 'a' | 'b' as ...]`): outer `K = 'narrow'` must not overwrite the inner-bound `K`.
type ShadowedRenameProbe<K extends string> = K extends 'narrow' ? {
  [K in 'a' | 'b' as `p_${ K }`]: number[];
} : never;
declare const narrowed: ShadowedRenameProbe<'narrow'>;
narrowed['p_a'].at(0);
narrowed['p_b'].includes(1);
