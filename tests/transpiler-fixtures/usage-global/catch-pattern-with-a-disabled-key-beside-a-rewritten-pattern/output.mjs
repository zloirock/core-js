import "core-js/modules/es.json.parse";
// A catch parameter destructures a method whose line is disabled, inside a function that shares
// its declaration with a static pattern. Nothing is added for the disabled key: the only
// module is the one of `JSON.parse`.
export function guard(run) {
  const {
      parse
    } = JSON,
    attempt = () => {
      try {
        run();
      } catch ({
        // core-js-disable-next-line
        at
      }) {
        return at;
      }
    };
  return [parse, attempt];
}