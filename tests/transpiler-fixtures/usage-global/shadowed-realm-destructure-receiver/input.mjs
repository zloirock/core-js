// Extract the instance property from the parameter that shadows the realm name.
export function read(self) {
  const { at } = self;
  return at;
}
