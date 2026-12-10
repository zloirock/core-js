import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.math.trunc";
import "core-js/modules/web.self";
// Usage-global keeps parenthesized and unsealed optional-chain proxy-global calls verbatim while
// injecting `es.array.of`, `es.math.trunc`, `es.global-this`, and `web.self` (guard placement is pure-only).
export const sealedStatic = (globalThis.window?.Array.of)(5);
export const sealedDeepNav = (globalThis.window?.self.Math.trunc)(1.5);
export const doubleSealed = (globalThis.window?.Array.of)(5);
export const sealedOptionalCall = globalThis.window?.Array.of?.(5);
export const inChainCall = globalThis.window?.Array.of(5);
export const sealedMemberRead = (globalThis.window?.self).Math.trunc(1.5);