import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// A prefix runs once and its own polyfill claims survive the outer guard render.
// Distinct statics and instance methods keep the prefix claim and each chain independently observable.
export const instance = (effect(), globalThis.window)?.self?.Array.of(8).at(0);
export const prefix = ([2].findLast(Boolean), globalThis.window)?.self.Object.assign({}, {});
export const sealed = ((effect(), globalThis.window)?.self).Object.entries({
  a: 1
});
export const noPrefix = globalThis.window?.self?.Object.values({
  a: 1
}).includes(1);