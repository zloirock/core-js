'use strict';
var $ = require('../internals/export');
var animationFrame = require('../internals/animation-frame');

// `cancelAnimationFrame` method
// https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animationframeprovider-cancelanimationframe
$({ global: true, bind: true, enumerable: true, forced: animationFrame.forced }, {
  cancelAnimationFrame: animationFrame.cancel
});
