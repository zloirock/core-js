// The parameter default keeps its instance entries lookup. The nested property and array-element selections
// guard the Object.keys and Object.values statics by receiver identity.
function viaParamDefault([{ entries: e }] = [c ? Object : userObj]) { return e; }
const { w: { keys: viaKeyed } } = { w: c ? Object : userObj };
const { w: [{ values: viaKeyedArray }] } = { w: [c ? Object : userObj] };
export { viaParamDefault, viaKeyed, viaKeyedArray };
