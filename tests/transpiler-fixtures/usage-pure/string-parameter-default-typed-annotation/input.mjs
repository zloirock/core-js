// Typed parameter destructuring with a string default folds the annotation and default arms:
// `Pick<string[], "at"> = "abc"` uses generic `instance/at`, while `string = "abc"` narrows to `string/instance/includes`.
export function fromPick({ at }: Pick<string[], 'at'> = 'abc') { return at; }
export function fromString({ includes }: string = 'abc') { return includes; }
