// `ThisParameterType<typeof fn>` answers `Object` only when `fn` declares no `this` param:
// `none.at(0)` stays raw (`Object` suppresses generic `_at`), an opaque `this` falls back to
// generic `_at`, and `this: number[]` narrows `known.includes(1)` to `_includesMaybeArray`.
import type { Opaque } from "./opaque";
declare function withOpaqueThis(this: Opaque): void;
declare const opaque: ThisParameterType<typeof withOpaqueThis>;
export const first = opaque.at(0);

declare function withArrayThis(this: number[]): void;
declare const known: ThisParameterType<typeof withArrayThis>;
export const last = known.includes(1);

declare function withoutThis(): void;
declare const none: ThisParameterType<typeof withoutThis>;
// @ts-expect-error probing that Object suppresses generic `.at` polyfill
export const kept = none.at(0);
