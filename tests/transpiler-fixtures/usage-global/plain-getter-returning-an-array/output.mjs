import "core-js/modules/es.array.at";
// A nested getter returning a plain value needs neither its object nor a call.
// Keep the direct instance helper on its result.
const {
  outer: {
    data: {
      at
    }
  }
} = {
  outer: {
    get data() {
      return [1, 2];
    }
  }
};
use(at);