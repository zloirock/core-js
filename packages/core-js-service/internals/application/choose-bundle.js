import createMatcher from '../domain/matcher.js';

export default function createChooseBundle(plan, { resolve }) {
  const match = createMatcher(plan);

  return function chooseBundle(headers, acceptedEncodings) {
    return match(resolve(headers, acceptedEncodings));
  };
}
