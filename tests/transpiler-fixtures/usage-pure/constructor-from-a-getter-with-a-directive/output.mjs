import _Array$from from "@core-js/pure/actual/array/from";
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
use(_Array$from('ab'));