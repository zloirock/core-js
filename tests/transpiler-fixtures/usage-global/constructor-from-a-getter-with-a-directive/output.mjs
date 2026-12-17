import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// A directive in the getter body does not change the returned constructor.
const config = {
  get List() {
    'use strict';

    return Array;
  }
};
const {
  List
} = config;
use(List.from('ab'));