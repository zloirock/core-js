import _forEachMaybeDomCollections from "@core-js/pure/actual/dom-collections/instance/for-each";
var _ref;
// The childNodes collection is a NodeList. Its forEach call uses the DOM collections helper.
_forEachMaybeDomCollections(_ref = document.body.childNodes).call(_ref, el => console.log(el));