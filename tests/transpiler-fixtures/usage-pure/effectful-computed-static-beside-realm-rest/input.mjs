// Run the key effect before copying the rest, even when Promise is absent.
// Native rest may read the excluded constructor after the effect.
const { Promise: { [(effect(), 'all')]: all }, ...rest } = globalThis;
use(all, rest);
