import createMatcher from '../domain/matcher.js';

export default function createChooseBundle(plan, { resolve, ...compat }) {
  const match = createMatcher(plan, compat);

  return function chooseBundle(headers, acceptedEncodings) {
    return match(resolve(headers, acceptedEncodings));
  };
}
