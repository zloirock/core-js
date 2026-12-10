// Static-entry reverse-mapping lock for statics-only owner `object` -> `Object`: although
// `@core-js/pure/actual/object` exports a non-constructible namespace object at runtime, static
// analysis still maps `super.assign` and `super.fromEntries` to `_Object$assign` / `_Object$fromEntries`.
import MyObject from '@core-js/pure/actual/object';
class Recorder extends MyObject {
  static merge(target, source) {
    return super.assign(target, source);
  }
  static rebuild(entries) {
    return super.fromEntries(entries);
  }
}
