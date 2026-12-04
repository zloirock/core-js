// A member assignment stores Map for a later new expression. This slot uses the whole Map entry.
const held = { k: Object };
held.k = Map;
use(new held.k());
