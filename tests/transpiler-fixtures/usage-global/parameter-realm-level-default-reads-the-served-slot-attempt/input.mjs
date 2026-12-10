// An arrow parameter default `= self` serves `Promise.try` while keeping its inner `= WeakMap` default live.
export const attempt = ({ Promise: { try: run } = WeakMap } = self) => run;
