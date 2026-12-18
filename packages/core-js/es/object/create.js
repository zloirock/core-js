'use strict';
require('../../modules/es.object.create');
var path = require('../../internals/path');

var Object = path.Object;

var $create = module.exports = function create(P, D) {
  return Object.create(P, D);
};

if (Object.create.sham) $create.sham = true;
