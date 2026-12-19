// Imported binding called as an instance method: without a known receiver type, `items.at(0)`
// must fall back to generic instance dispatch (`_at`).
import { items } from './data';
const result = items.at(0);
