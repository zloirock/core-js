// Closed calls to typed defaulted parameters narrow to the active runtime arm:
// omitting the argument uses `string/instance/at`, and passing an array uses `array/instance/includes`.
function fromPick({ at }: Pick<string[], 'at'> = 'abc') { return at; }
function fromRecord({ includes }: Record<'includes', String['includes']> = 'abc') { return includes; }
export const omitted = fromPick();
export const supplied = fromRecord(['a']);
