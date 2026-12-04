// A private method named #at is called through its private name. It needs no public at ponyfill.
class C {
  #at(i) {
    return i;
  }
  get(i) {
    return this.#at(i);
  }
}