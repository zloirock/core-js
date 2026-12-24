// The template argument binds T, so the array default cannot rule out
// string includes. Both receiver families must remain available.
declare function pick<T extends string = 'a'>(s: `pre-${T}`): T extends 'a' ? number[] : string;
export const result = pick('pre-b').includes('x');
