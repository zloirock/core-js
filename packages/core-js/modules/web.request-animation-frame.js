'use strict';
var $ = require('../internals/export');
var animationFrame = require('../internals/animation-frame');

// `requestAnimationFrame` method
// https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#dom-animationframeprovider-requestanimationframe
$({ global: true, bind: true, enumerable: true, forced: animationFrame.forced }, {
  requestAnimationFrame: animationFrame.request
});
