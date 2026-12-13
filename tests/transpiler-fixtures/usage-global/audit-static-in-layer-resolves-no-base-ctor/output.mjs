import "core-js/modules/es.number.is-nan";
// `Number.isNaN` IS in the default `actual` layer, so usage resolution returns its own module.
// usage-global injects just that static (es.number.is-nan) and must NOT fall through to the base
// `Number` constructor suite (es.number.constructor) - the base-ctor fallback fires only for a
// recognized static whose module is filtered out of the layer, or an unrecognized property
Number.isNaN(src);