import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { mock } from 'node:test';
import { parse } from 'parse5';
import createService from '@core-js/service';
import createScriptTag, { prepareDocumentScriptTag } from '../../packages/core-js-service/internals/ui/script-tag.js';

const SRC = '/__core-js/abc.js';

function inserter(parseHTML) {
  const reported = [];
  const insert = createScriptTag({
    parseHTML,
    warn(condition) {
      reported.push(condition);
      return true;
    },
  });

  return { insert, reported };
}

const { insert, reported } = inserter();
function tagged(prefix) {
  return insert(prefix, { src: SRC });
}

// the tag has to run before the code counting on it, so it goes as early as it can - and never
// before the charset declaration: one pushed past the first 1024 bytes stops working, breaking the
// whole page rather than the tag
strictEqual(tagged('<!doctype html><html><head><meta charset="utf-8"><title>x</title>'),
  '<!doctype html><html><head><meta charset="utf-8"><script src="/__core-js/abc.js"></script><title>x</title>',
  'script-tag-2 #1');
// the other spelling of the same declaration, which a pattern is easy to miss
strictEqual(tagged('<head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>x</title>'),
  '<head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">'
  + '<script src="/__core-js/abc.js"></script><title>x</title>', 'script-tag-2 #2');

strictEqual(tagged('<!doctype html><html><head><title>x</title>'),
  '<!doctype html><html><head><script src="/__core-js/abc.js"></script><title>x</title>', 'script-tag-1 #1');
strictEqual(tagged('<!doctype html><html><body>'),
  '<!doctype html><html><script src="/__core-js/abc.js"></script><body>', 'script-tag-1 #2');
// never at the very start of a document that has a doctype: a doctype that is not first puts the
// page into quirks mode, and that breaks the page rather than the tag
strictEqual(tagged('<!DOCTYPE html>\n<body>'),
  '<!DOCTYPE html><script src="/__core-js/abc.js"></script>\n<body>', 'script-tag-1 #3');
strictEqual(tagged('<script src="/app.js"></script>'),
  '<script src="/__core-js/abc.js"></script><script src="/app.js"></script>', 'script-tag-1 #4');
strictEqual(tagged('<p>a fragment</p>'), '<script src="/__core-js/abc.js"></script><p>a fragment</p>',
  'script-tag-1 #5');

// an anchor found inside a COMMENT is a tag that never runs, and nothing anywhere says so.
// A commented-out script at the top of a page is ordinary, and so is a conditional comment
// carrying an `<html>` tag
strictEqual(tagged('<!-- <script src="/analytics.js"></script> --><p>x</p>'),
  '<script src="/__core-js/abc.js"></script><!-- <script src="/analytics.js"></script> --><p>x</p>',
  'script-tag-1 #6');
strictEqual(tagged('<!--[if lt IE 9]><html class="ie8"><![endif]--><!doctype html><head>'),
  '<!--[if lt IE 9]><html class="ie8"><![endif]--><!doctype html><head>'
  + '<script src="/__core-js/abc.js"></script>', 'script-tag-1 #7');
// an unterminated comment swallows the rest of the prefix, as it does in a browser
strictEqual(tagged('<!-- <head>'), '<script src="/__core-js/abc.js"></script><!-- <head>',
  'script-tag-1 #8');

// and the charset declaration is looked for among the META TAGS, not as a word: it occurs inside
// inline scripts too, and taking the `>` that follows it there puts the tag after the page's own
// code - late is indistinguishable from absent
strictEqual(tagged('<head><script>var s = "charset=utf-8";</script>'),
  '<head><script src="/__core-js/abc.js"></script><script>var s = "charset=utf-8";</script>',
  'script-tag-2 #3');

// the same response can pass through twice - two routers, a re-entrant pipeline
const once = tagged('<head>');

strictEqual(tagged(once), once, 'script-tag-1 #27');
deepStrictEqual(reported, [], 'reusing the installed script emits no warning');

// what is looked for is the TAG: a page that merely links to the bundle - a status page, a
// documentation sample - carries the address as well, and skipping it would leave that page
// without polyfills and without a word
const linking = `<head><a href="${ SRC }">the bundle</a>`;

ok(tagged(linking).startsWith(`<head><script src="${ SRC }"></script>`), 'script-tag-1 #28');

// a policy that blocks the tag fails where nobody looks - modern browsers stay quiet about it, and
// the page breaks on the old ones the polyfills were for
function withPolicy(csp, prefix = '<head>') {
  const { insert: tag, reported: warnings } = inserter();
  return { markup: tag(prefix, { src: SRC, csp }), warnings };
}

const nonce = withPolicy("script-src 'nonce-r4nd0m' 'strict-dynamic'");

strictEqual(nonce.markup, '<head><script src="/__core-js/abc.js" nonce="r4nd0m"></script>', 'script-tag-3 #1');
deepStrictEqual(nonce.warnings, [], 'script-tag-3 #2');

// `script-src` is what applies; `default-src` only when there is no `script-src`
strictEqual(withPolicy("default-src 'nonce-fallback'").markup,
  '<head><script src="/__core-js/abc.js" nonce="fallback"></script>', 'script-tag-3 #3');
strictEqual(withPolicy("default-src 'nonce-fallback'; script-src 'self'").markup,
  '<head><script src="/__core-js/abc.js"></script>', 'script-tag-3 #4');

// `'self'` lets the tag through on its own, so there is nothing to report
deepStrictEqual(withPolicy("script-src 'self'").warnings, [], 'script-tag-3 #5');
deepStrictEqual(withPolicy(null).warnings, [], 'script-tag-3 #6');
deepStrictEqual(withPolicy('img-src https://example.com').warnings, [], 'script-tag-3 #7');

// a policy of hashes alone cannot be fixed by anything we can put in the tag, and one carrying
// `strict-dynamic` without a nonce ignores `'self'` too - both are reported to the developer
deepStrictEqual(withPolicy("script-src 'sha256-abc'").warnings, ['script-tag:csp'], 'script-tag-3 #8');
deepStrictEqual(withPolicy("script-src 'self' 'strict-dynamic'").warnings, ['script-tag:csp'],
  'script-tag-3 #9');

// and `'none'` alone is the exception: the page runs no script, so it is missing nothing. the
// error page a framework generates for itself carries exactly that policy, and a complaint about it
// sends the developer looking at pages that are fine
const nothing = withPolicy("default-src 'none'");

strictEqual(nothing.markup, '<head>', 'script-tag-3 #10');
deepStrictEqual(nothing.warnings, [], 'script-tag-3 #11');
strictEqual(withPolicy("script-src 'none'").markup, '<head>', 'script-tag-3 #12');

// beside any other source a browser ignores the keyword, and so do we
strictEqual(withPolicy("script-src 'none' 'self'").markup,
  '<head><script src="/__core-js/abc.js"></script>', 'script-tag-3 #13');

// and the other spelling of the same thing: a directive whose source list is EMPTY blocks every
// script too, so it is a page that runs none - the tag would be inserted and silently blocked
const empty = withPolicy('script-src');

strictEqual(empty.markup, '<head>', 'script-tag-3 #14');
deepStrictEqual(empty.warnings, [], 'script-tag-3 #15');
strictEqual(withPolicy('default-src').markup, '<head>', 'script-tag-3 #16');
// a directive that only STARTS like one of ours is not one of ours
strictEqual(withPolicy('default-src-foo').markup,
  '<head><script src="/__core-js/abc.js"></script>', 'script-tag-3 #17');

const opening = '<!doctype html><head>';
const tag = `<script src="${ SRC }"></script>`;
const { scriptTag } = createService({ scope: [], targets: { ie: '11' } });
const bomOpening = '\uFEFF<!doctype html><!-- comment --><head><meta charset="utf-8">';
strictEqual(scriptTag(bomOpening, { src: SRC }), bomOpening + tag, 'script-tag-2 #6');
strictEqual(scriptTag(bomOpening + tag, { src: SRC }), bomOpening + tag, 'script-tag-2 #7');
for (const content of [
  '<script>const template = "<meta charset=utf-8>";</script>',
  '<title>Example: <meta charset=utf-8></title>',
  '<template><meta charset="utf-8"></template>',
  '<script src="/app.js"></script><meta charset="utf-8">',
]) strictEqual(tagged(opening + content), opening + tag + content, 'script-tag-2 #4');

for (const content of [
  `<!-- ${ tag } -->`,
  `<template>${ tag }</template>`,
  `<script type="application/json" src="${ SRC }"></script>`,
  `<img src="${ SRC }">`,
]) strictEqual(tagged(opening + content), opening + tag + content, 'script-tag-1 #9');
const installed = `${ opening }<SCRIPT type=text/javascript SRC='${ SRC }'></SCRIPT>`;
strictEqual(tagged(installed), installed, 'script-tag-1 #10');

const encodedSrc = '/menu-%C3%A9%20files/%2Fassets/polyfills.js';
const localizedTag = `<script nonce="kept" src="${ encodedSrc }"></script>`;
const applicationTag = '<script src="/app.js"></script>';
strictEqual(insert(opening + applicationTag + localizedTag, { src: encodedSrc }),
  opening + localizedTag + applicationTag, 'script-tag-1 #22');
const literalTag = '<script src="/menu-\u00E9 files/%2Fassets/polyfills.js"></script>';
strictEqual(insert(opening + literalTag, { src: encodedSrc }),
  `${ opening }<script src="${ encodedSrc }"></script>${ literalTag }`, 'script-tag-1 #23');

const quotedSrc = '/assets.js?label="app"&theme=light';
const quotedTag = '<script src="/assets.js?label=&quot;app&quot;&amp;theme=light"></script>';
strictEqual(insert(opening, { src: quotedSrc }), opening + quotedTag, 'script-tag-1 #24');
strictEqual(insert(opening + quotedTag, { src: quotedSrc }), opening + quotedTag, 'script-tag-1 #25');

strictEqual(withPolicy("script-src 'none'; script-src-elem 'self'").markup, tagged('<head>'), 'script-tag-3 #18');
strictEqual(withPolicy("script-src-elem 'self'; script-src 'none'").markup, tagged('<head>'), 'script-tag-3 #19');
strictEqual(withPolicy("script-src 'self'; script-src-elem 'none'").markup, '<head>', 'script-tag-3 #20');

const policies = ["script-src 'none'", "script-src-elem 'self'"];
for (const csp of [policies, policies.toReversed(), policies.join(', ')]) {
  deepStrictEqual(withPolicy(csp), { markup: '<head>', warnings: [] }, 'script-tag-3 #21');
}
const currentPolicies = ["script-src 'nonce-first'"];
const render = prepareDocumentScriptTag(insert, currentPolicies);
currentPolicies[0] = "script-src 'nonce-final'";
strictEqual(render('<head>', { src: SRC, csp: currentPolicies }), `<head><script src="${ SRC }" nonce="final"></script>`,
  'script-tag-3 #33');

const sharedNonce = withPolicy(["script-src 'nonce-first' 'nonce-shared'", "default-src 'nonce-shared'"]);
strictEqual(sharedNonce.markup, `<head><script src="${ SRC }" nonce="shared"></script>`, 'script-tag-3 #22');
deepStrictEqual(sharedNonce.warnings, [], 'script-tag-3 #23');
const cdnPolicy = ["script-src 'nonce-one' 'nonce-common'", "script-src https://cdn.example 'nonce-common'"];
for (const csp of [cdnPolicy, cdnPolicy.toReversed()]) {
  deepStrictEqual(withPolicy(csp), {
    markup: `<head><script src="${ SRC }" nonce="common"></script>`,
    warnings: [],
  }, 'script-tag-3 #26');
}
deepStrictEqual(withPolicy(["script-src 'nonce-one'", "script-src 'nonce-two'"]).warnings, ['script-tag:csp'], 'script-tag-3 #24');
const documentHead = '<head><base href="https://cdn.example/"><meta charset="utf-8">';
const sharedPolicies = ["script-src 'self' 'nonce-shared'", "script-src 'nonce-other' 'nonce-shared'"];
for (const csp of [sharedPolicies, sharedPolicies.toReversed()]) {
  deepStrictEqual(withPolicy(csp, documentHead), {
    markup: `${ documentHead }<script src="${ SRC }" nonce="shared"></script>`,
    warnings: [],
  }, 'script-tag-3 #28');
}
for (const origin of ["'self'", 'https://app.example']) {
  const conflictingPolicies = [`script-src ${ origin } 'nonce-one'`, "script-src https://cdn.example 'nonce-two'"];
  for (const csp of [conflictingPolicies, conflictingPolicies.toReversed(), conflictingPolicies.join(', ')]) {
    deepStrictEqual(withPolicy(csp), { markup: `<head>${ tag }`, warnings: ['script-tag:csp'] }, 'script-tag-3 #27');
  }
}

const app = '<script>window.start()</script>';
const existing = `<SCRIPT nonce="kept" src='${ SRC }'></SCRIPT>`;
const charset = '<meta charset=utf-8>';
const pagePolicies = ["script-src 'self' 'nonce-other'", "script-src https://cdn.example 'nonce-kept'"];
for (const scripts of [existing + app, app + existing]) {
  deepStrictEqual(withPolicy(pagePolicies, opening + scripts), { markup: opening + existing + app, warnings: [] }, 'script-tag-3 #29');
}
strictEqual(tagged(opening + charset + app + existing), opening + charset + existing + app, 'script-tag-1 #11');
strictEqual(tagged(opening + existing + app), opening + existing + app, 'script-tag-1 #12');
const cut = `<script src='${ SRC }'>`;
strictEqual(tagged(`${ opening + app + cut }ignored`), `${ opening + cut }</script>${ app
}<script type="application/octet-stream">ignored`, 'script-tag-1 #13');
const escaped = `<script src="&#47;${ SRC.slice(1) }"></script>`;
for (const spelling of [escaped, escaped.replaceAll('"', "'"), escaped.replaceAll('"', '')]) {
  strictEqual(tagged(opening + spelling), opening + spelling, 'script-tag-1 #14');
}
const quoted = '<html lang="en" data-example=">"><head>';
strictEqual(tagged(quoted + charset + app), quoted + charset + tag + app, 'script-tag-2 #5');

const dataFirst = `${ opening }<script type="application/json">{}</script>${ existing }${ app }`;
strictEqual(tagged(dataFirst), dataFirst, 'script-tag-1 #15');

const namedReference = `<script src="&sol;${ SRC.slice(1) }" nonce="kept"></script>`;
const otherScript = '<script src="/app.js"></script>';
const parseHTML = mock.fn(parse);
const { insert: insertWithParser } = inserter(parseHTML);
for (const content of [
  `${ otherScript }<title>A &amp; B</title>`,
  `${ otherScript }</head><img src="/photo?w=48&amp;h=48">`,
  `<script data-src="/lazy?v=1&amp;lang=en"></script>${ otherScript }`,
]) {
  strictEqual(insertWithParser(opening + content, { src: SRC }), opening + tag + content, 'script-tag-1 #17');
}
strictEqual(parseHTML.mock.callCount(), 0, 'script-tag-1 #18');
strictEqual(insertWithParser(opening + app + namedReference, { src: SRC }), opening + namedReference + app, 'script-tag-1 #16');
strictEqual(parseHTML.mock.callCount(), 1, 'script-tag-1 #19');
for (const script of [
  `<SCRIPT data-label="> &lt;" SRC="&sol;${ SRC.slice(1) }"></SCRIPT>`,
  `<script data-label="x"src=&sol;${ SRC.slice(1) }></script>`,
  `<script data-label="<br>" src='&sol;${ SRC.slice(1) }'></script>`,
]) strictEqual(tagged(opening + app + script), opening + script + app, 'script-tag-1 #20');
