'use strict';
var createIterResultObject = require('../internals/create-iter-result-object');

// circular doubly linked list
var createList = function () {
  var list = { prev: null, next: null };
  return list.prev = list.next = list;
};

var add = function (list, item) {
  item.prev = list.prev;
  item.next = list;
  return list.prev = list.prev.next = item;
};

var remove = function (item) {
  item.prev.next = item.next;
  item.next.prev = item.prev;
  item.prev = item.next = null;
  return item;
};

// Results of overlapping requests in the order of the source.
// Each read of the source takes a slot, the first slot gets the first of waiting requests
// as soon as it's known that this slot has a result.
var Results = function () {
  this.requests = createList();
  this.slots = createList();
};

Results.prototype = {
  request: function (resolve, reject) {
    add(this.requests, { prev: null, next: null, resolve: resolve, reject: reject });
  },
  // the last requests get nothing
  finish: function (count) {
    var request = this.requests;
    for (var i = 0; i < count; i++) request = request.prev;
    while (count--) {
      var next = request.next;
      remove(request).resolve(createIterResultObject(undefined, true));
      request = next;
    }
  },
  // slots of one inner iterator share the group
  slot: function (group) {
    var slot = add(this.slots, {
      prev: null,
      next: null,
      group: group,
      known: false,
      dropped: false,
      request: null,
      method: null,
      value: undefined
    });
    if (!group) slot.group = slot;
    return slot;
  },
  advance: function () {
    var slot;
    while ((slot = this.slots.next).known) {
      slot.request = remove(this.requests.next);
      if (remove(slot).method) slot.request[slot.method](slot.value);
    }
  },
  // the slot has a result, so all previous slots of the same group have it too
  confirm: function (slot) {
    var group = slot.group;
    while (!slot.known && slot.group === group) {
      slot.known = true;
      slot = slot.prev;
    }
    this.advance();
  },
  settle: function (slot, method, value) {
    if (slot.dropped) return;
    if (slot.request) return slot.request[method](value);
    slot.method = method;
    slot.value = value;
    this.confirm(slot);
  },
  // drop this slot and the next ones, all or only of the same group, returns the number of requests without a slot
  drop: function (slot, group) {
    var count = 0;
    while (slot !== this.slots && slot.group === (group || slot.group)) {
      var next = slot.next;
      remove(slot).dropped = true;
      slot = next;
      count++;
    }
    this.advance();
    return count;
  }
};

module.exports = Results;
