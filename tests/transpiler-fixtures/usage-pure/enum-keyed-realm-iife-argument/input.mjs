// The enum names the realm constructor supplied to the immediate call.
// Resolve the static before stripping the enum.
enum Keys { owner = 'Array' }
export const f = (({ from }) => from)(globalThis[Keys.owner]);
