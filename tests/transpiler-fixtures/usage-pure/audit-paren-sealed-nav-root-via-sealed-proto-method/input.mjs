// Prototype-method call through a sealed probe receiver swaps only the constructor sub-receiver
// ahead of `.prototype.has.call(...)`.
export const viaSealedProtoMethod = (globalThis.window?.self.window).Map.prototype.has.call(new Map(), 5);
