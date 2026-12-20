// Arrow return annotation `: string` narrows an opaque body without literal masking.
declare const raw: any;
const getStr = (): string => raw;
getStr().at(-1);
