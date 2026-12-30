![logo](https://user-images.githubusercontent.com/2213682/146607186-8e13ddef-26a4-4ebf-befd-5aac9d77c090.png)

<div align="center">

[![fundraising](https://opencollective.com/core-js/all/badge.svg?label=fundraising)](https://opencollective.com/core-js) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/zloirock/core-js/blob/master/CONTRIBUTING.md) [![version](https://img.shields.io/npm/v/core-js.svg)](https://www.npmjs.com/package/core-js) [![core-js downloads](https://img.shields.io/npm/dm/core-js.svg?label=npm%20i%20core-js)](https://npm-stat.com/charts.html?package=core-js&package=core-js-pure&package=core-js-compat&from=2014-11-18) [![core-js-pure downloads](https://img.shields.io/npm/dm/core-js-pure.svg?label=npm%20i%20core-js-pure)](https://npm-stat.com/charts.html?package=core-js&package=core-js-pure&package=core-js-compat&from=2014-11-18)

</div>

<div align="center">

**[Documentation](https://core-js.io/docs)** · **[Playground](https://core-js.io/playground)** · **[Compatibility](https://zloirock.github.io/core-js/master/compat/)** · **[Blog](https://core-js.io/blog)** · **[Changelog](./CHANGELOG.md)** · **[Contributing](./CONTRIBUTING.md)** · **[Security policy](./SECURITY.md)**

</div>

**I highly recommend reading this: [So, what's next?](https://core-js.io/blog/2023-02-14-so-whats-next)**
---

> Modular standard library for JavaScript. Includes polyfills for ECMAScript up to 2026: [promises](https://core-js.io/docs/features/ecmascript/promise), [collections](https://core-js.io/docs/features/ecmascript/collections), [iterators](https://core-js.io/docs/features/ecmascript/iterator), [explicit resource management](https://core-js.io/docs/features/ecmascript/explicit-resource-management), [typed arrays](https://core-js.io/docs/features/ecmascript/typed-arrays), many other features, ECMAScript proposals, some cross-platform WHATWG / W3C features like [`URL`](https://core-js.io/docs/features/web-standards/url) and [`structuredClone`](https://core-js.io/docs/features/web-standards/structured-clone). You can load only required features or use it without global namespace pollution.

## Raising funds

`core-js` isn't backed by a company, so the future of this project depends on you. Become a sponsor or a backer if you are interested in `core-js`: 


| Platform | Link / Address |
|--------------------|-------------------|
| **Open Collective** | [https://opencollective.com/core-js](https://opencollective.com/core-js) |
| **Patreon** | [https://patreon.com/zloirock](https://patreon.com/zloirock) |
| **Boosty** | [https://boosty.to/zloirock](https://boosty.to/zloirock) |
| **Bitcoin** | `bc1qlea7544qtsmj2rayg0lthvza9fau63ux0fstcz` |
| **Alipay** | <img src="https://user-images.githubusercontent.com/2213682/219464783-c17ad329-17ce-4795-82a7-f609493345ed.png" width="150"/> |
| **Trading Fees $COREJS** | `HQasg9aKwQzHvAQn2zD1mhVmht84BACdeycJLYEwBAGS` |



> ### Disclaimer
The $COREJS contract operates within a highly volatile and high-risk market environment. Contributions generated through its tax mechanism are appreciated as support for the `core-js` project. Support is voluntary, and participation is entirely at each individual’s discretion.
---

<a href="https://opencollective.com/core-js/sponsor/0/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/0/avatar.svg" alt="Sponsor 1"></a><a href="https://opencollective.com/core-js/sponsor/1/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/1/avatar.svg" alt="Sponsor 2"></a><a href="https://opencollective.com/core-js/sponsor/2/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/2/avatar.svg" alt="Sponsor 3"></a><a href="https://opencollective.com/core-js/sponsor/3/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/3/avatar.svg" alt="Sponsor 4"></a><a href="https://opencollective.com/core-js/sponsor/4/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/4/avatar.svg" alt="Sponsor 5"></a><a href="https://opencollective.com/core-js/sponsor/5/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/5/avatar.svg" alt="Sponsor 6"></a><a href="https://opencollective.com/core-js/sponsor/6/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/6/avatar.svg" alt="Sponsor 7"></a><a href="https://opencollective.com/core-js/sponsor/7/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/7/avatar.svg" alt="Sponsor 8"></a><a href="https://opencollective.com/core-js/sponsor/8/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/8/avatar.svg" alt="Sponsor 9"></a><a href="https://opencollective.com/core-js/sponsor/9/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/9/avatar.svg" alt="Sponsor 10"></a><a href="https://opencollective.com/core-js/sponsor/10/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/10/avatar.svg" alt="Sponsor 11"></a><a href="https://opencollective.com/core-js/sponsor/11/website" target="_blank"><img src="https://opencollective.com/core-js/sponsor/11/avatar.svg" alt="Sponsor 12"></a>

---

<a href="https://opencollective.com/core-js#backers" target="_blank"><img src="https://opencollective.com/core-js/backers.svg?width=890" alt="Backers"></a>

---

[*Example of usage*](https://core-js.io/playground#code=import+%27core-js%2Factual%27%3B%0A%0Aawait+Promise.try%28%28%29+%3D%3E+42%29%3B+%2F%2F+%3D%3E+42%0A%0Anew+Set%28%5B1%2C+2%2C+3%5D%29.union%28new+Set%28%5B3%2C+4%2C+5%5D%29%29%3B+%2F%2F+%3D%3E+Set+%7B+1%2C+2%2C+3%2C+4%2C+5+%7D%0A%0A%5B3%2C+1%2C+2%5D.toSorted%28%29%3B+%2F%2F+%3D%3E+%5B1%2C+2%2C+3%5D%0A%0AMath.sumPrecise%28%5B1e20%2C+0.1%2C+-1e20%5D%29%3B+%2F%2F+%3D%3E+0.1%0A%0AIterator.concat%28%5B1%2C+2%5D%2C+function+%2A+%28i%29+%7B+while+%28true%29+yield+i%2B%2B%3B+%7D%283%29%29%0A++.drop%281%29.take%285%29%0A++.filter%28it+%3D%3E+it+%25+2%29%0A++.map%28it+%3D%3E+it+%2A%2A+2%29%0A++.toArray%28%29%3B+%2F%2F+%3D%3E+%5B9%2C+25%5D%0A%0AstructuredClone%28new+Set%28%5B1%2C+2%2C+3%5D%29%29%3B+%2F%2F+%3D%3E+Set+%7B+1%2C+2%2C+3+%7D):
```js
import 'core-js/actual';

await Promise.try(() => 42); // => 42

new Set([1, 2, 3]).union(new Set([3, 4, 5])); // => Set { 1, 2, 3, 4, 5 }

[3, 1, 2].toSorted(); // => [1, 2, 3]

Math.sumPrecise([1e20, 0.1, -1e20]); // => 0.1

Iterator.concat([1, 2], function * (i) { while (true) yield i++; }(3))
  .drop(1).take(5)
  .filter(it => it % 2)
  .map(it => it ** 2)
  .toArray(); // => [9, 25]

structuredClone(new Set([1, 2, 3])); // => Set { 1, 2, 3 }
```

*You can load only required features*:
```js
import 'core-js/actual/promise';
import 'core-js/actual/set';
import 'core-js/actual/iterator';
import 'core-js/actual/array/to-sorted';
import 'core-js/actual/math/sum-precise';
import 'core-js/actual/structured-clone';

await Promise.try(() => 42); // => 42

new Set([1, 2, 3]).union(new Set([3, 4, 5])); // => Set { 1, 2, 3, 4, 5 }

[3, 1, 2].toSorted(); // => [1, 2, 3]

Math.sumPrecise([1e20, 0.1, -1e20]); // => 0.1

Iterator.concat([1, 2], function * (i) { while (true) yield i++; }(3))
  .drop(1).take(5)
  .filter(it => it % 2)
  .map(it => it ** 2)
  .toArray(); // => [9, 25]

structuredClone(new Set([1, 2, 3])); // => Set { 1, 2, 3 }
```

*Or use it without global namespace pollution*:
```js
import Promise from 'core-js-pure/actual/promise';
import Set from 'core-js-pure/actual/set';
import Iterator from 'core-js-pure/actual/iterator';
import toSorted from 'core-js-pure/actual/array/to-sorted';
import sumPrecise from 'core-js-pure/actual/math/sum-precise';
import structuredClone from 'core-js-pure/actual/structured-clone';

await Promise.try(() => 42); // => 42

new Set([1, 2, 3]).union(new Set([3, 4, 5])); // => Set { 1, 2, 3, 4, 5 }

toSorted([3, 1, 2]); // => [1, 2, 3]

sumPrecise([1e20, 0.1, -1e20]); // => 0.1

Iterator.concat([1, 2], function * (i) { while (true) yield i++; }(3))
  .drop(1).take(5)
  .filter(it => it % 2)
  .map(it => it ** 2)
  .toArray(); // => [9, 25]

structuredClone(new Set([1, 2, 3])); // => Set { 1, 2, 3 }
```

## Installation
```sh
# global version
npm install core-js@3.52.0
# version without global namespace pollution
npm install core-js-pure@3.52.0
# bundled global version
npm install core-js-bundle@3.52.0
```

## Documentation
The documentation is available on [core-js.io](https://core-js.io/docs):
- **[Usage](https://core-js.io/docs/usage)** - installation, entry points, usage with Babel and swc, custom build
- **[Features](https://core-js.io/docs/features/ecmascript/object)** - the catalog of our polyfills
- **[Engines](https://core-js.io/docs/engines)** - supported engines and compatibility data

---

<div align="center">

**[Documentation](https://core-js.io/docs)** · **[Playground](https://core-js.io/playground)** · **[Compatibility](https://zloirock.github.io/core-js/master/compat/)** · **[Blog](https://core-js.io/blog)** · **[Changelog](./CHANGELOG.md)** · **[Contributing](./CONTRIBUTING.md)** · **[Security policy](./SECURITY.md)**

</div>
