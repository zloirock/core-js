import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import createResolver from '../../packages/core-js-service/internals/domain/resolver.js';
import parseUserAgent from '../../packages/core-js-service/internals/infrastructure/ua-bowser.js';
import { CHROME, IE } from './user-agent-fixtures.mjs';

const resolve = createResolver({ parseUserAgent });

deepStrictEqual(parseUserAgent(CHROME), {
  browser: { name: 'Chrome', version: '143.0.0.0' },
  os: { name: 'Windows', version: 'NT 10.0' },
}, 'resolver-6 #41');
deepStrictEqual(parseUserAgent('Chrome'), {
  browser: { name: 'Chrome', version: null },
  os: { name: null, version: null },
}, 'resolver-6 #42');
strictEqual(parseUserAgent(''), null, 'resolver-1 #13');

// what these assertions are about is which engine and version a string identifies, so the pair is
// read back as `<engine> <version>` rather than spelled out at every one of them
function resolveUA(userAgent) {
  const target = resolve({ 'user-agent': userAgent });
  return target && `${ target.engine } ${ target.version }`;
}

for (const [platform, suffix] of [['Windows NT 10.0', ''], ['Android 14', '-android']]) {
  const prefix = `Mozilla/5.0 (${ platform })`;
  strictEqual(resolveUA(`${ prefix } AppleWebKit/537.36 Chrome/140 Safari/537.36`), `chrome${ suffix } 140`, 'resolver-3: Chrome major only');
  strictEqual(resolveUA(`${ prefix } Gecko/20100101 Firefox/140`), `firefox${ suffix } 140`, 'resolver-3: Firefox major only');
}

// https://unpkg.com/user-agents@2.1.177/dist/user-agents.json
// License: https://unpkg.com/user-agents@2.1.177/LICENSE
const IOS_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
// no `Version/` token: the browser writes its own instead
const IOS_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) CriOS/140.0.7339.100 Mobile/15E148 Safari/604.1';
const IOS_IN_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_3_1 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Mobile/15E148 musical_ly_15.9.1 JsSdk/2.0 WKWebView/1';

// CriOS reports the browser version while the polyfills depend on the iOS WebKit version.
strictEqual(resolveUA(IOS_CHROME), 'ios 18.7', 'resolver-5 #1');
strictEqual(resolveUA(IOS_SAFARI), 'ios 15.0', 'resolver-5 #2');
// asked for the desktop site, Chrome on iOS sends a Mac string and keeps only its own token, which no
// other system carries. The `Version/11.1.1` is a literal of that string, so the WebKit build is the
// one floor left - and without the frozen build there is none at all
// https://unpkg.com/user-agents@2.1.199/dist/user-agents.json
// License: https://unpkg.com/user-agents@2.1.199/LICENSE
const IOS_CHROME_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) CriOS/154 Version/11.1.1 Safari/605.1.15';

deepStrictEqual(resolve({ 'user-agent': IOS_CHROME_DESKTOP }), { engine: 'ios', version: '11.1' }, 'resolver-5 #3');
strictEqual(resolveUA(IOS_CHROME_DESKTOP.replaceAll('605.1.15', '604.4.7')), null, 'resolver-5 #4');
for (const token of ['EdgiOS', 'OPiOS']) {
  strictEqual(resolveUA(IOS_CHROME_DESKTOP.replace('CriOS', token)), 'ios 11.1', `resolver-5 #11: ${ token }`);
}

for (const platform of ['CPU iPad OS', 'CPU iPadOS', 'CPU iOS', 'CPU iPhone OS', 'CPU iPhoneOS']) {
  const safari = IOS_SAFARI.replace('CPU iPhone OS', platform);
  const stated = safari.replace('18_7', '13_3_1');
  strictEqual(resolveUA(stated), 'ios 13.3.1', `resolver-2: stated ${ platform }`);
  strictEqual(resolveUA(stated.toLowerCase()), 'ios 13.3.1', `resolver-2: lowercase stated ${ platform }`);
  strictEqual(resolveUA(safari), 'ios 15.0', `resolver-2: frozen ${ platform }`);
  strictEqual(resolveUA(safari.toLowerCase()), 'ios 15.0', `resolver-2: lowercase ${ platform }`);
  for (const browser of ['Chrome/140', 'Edg/140']) {
    strictEqual(resolveUA(safari.replace('Version/26.1', browser).toLowerCase()), 'ios 18.7', `resolver-5: lowercase ${ browser }`);
  }
}

strictEqual(resolveUA('Mozilla/5.0 (iPhone; CPU iOS 15.6.1 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Mobile/15E148'), 'ios 15.6.1', 'resolver-2: dotted CPU iOS');

const IOS_NO_VERSION = IOS_SAFARI.replace('CPU iPhone OS 18_7 ', '');

strictEqual(resolveUA(`${ IOS_NO_VERSION.replace('Version/26.1 ', '') } Reader iPadOS 26.1`), null, 'resolver-2: an app name ending in OS');
for (const browser of ['Chrome/140', 'Edg/140']) {
  strictEqual(resolveUA(IOS_NO_VERSION.replace('Version/26.1', browser).toLowerCase()), null, `resolver-5: no iOS version for ${ browser }`);
}
strictEqual(resolveUA(IOS_NO_VERSION.replace('Version/26.1', 'Firefox/120.0')), null, 'resolver-5 #5');
strictEqual(resolveUA(IOS_NO_VERSION.replace('Version/26.1', 'CriOS/140.0.7339.100')), null, 'resolver-5 #6');
// while an Android phone with an iPhone in its model name is not an Apple device at all
// https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/tests/test_device.yaml
// License: https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/LICENSE
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 4.1.5; iPhone5 Build/IMM76D) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/29.0.1547.72 Mobile Safari/537.36'), 'chrome 29.0.1547.72', 'resolver-5 #7');

strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 13; iPhone 15 Pro Max; wv) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36'), 'chrome 143.0.0.0', 'resolver-5 #8');
strictEqual(resolveUA(IOS_CHROME_DESKTOP.toLowerCase()), 'ios 11.1', 'resolver-5: lowercase desktop CriOS');

// Firefox Focus appends its own tokens to the desktop string. Its Version/ is a constant of the app.
const IOS_FOCUS_DESKTOP = IOS_CHROME_DESKTOP.replace('CriOS/154 Version/11.1.1 Safari/605.1.15', 'FxiOS/145 Mobile/15E148 Version/18.6');

strictEqual(resolveUA(IOS_FOCUS_DESKTOP), 'ios 11.1', 'resolver-5 #9');
strictEqual(resolveUA(IOS_FOCUS_DESKTOP.replace('FxiOS/145', 'FxiOS/155')), 'ios 11.1', 'resolver-5 #10');

// A WebView without a Safari version uses its frozen OS token as a lower bound.
strictEqual(resolveUA(IOS_SAFARI.replace('Version/26.1 ', '')), 'ios 18.7', 'resolver-2 #1');
// Ignore Version/ supplied by an app after its own product name.
strictEqual(resolveUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) EdgiOS/150.0.3179.54 Version/18.0 Mobile/15E148 Safari/604.1'), 'ios 17.5', 'resolver-2 #2');
strictEqual(resolveUA('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Mobile/15E148 YaBrowser/26.6.2.732.10 Safari/604.1 SA/3 Version/26.5'), 'ios 18.7', 'resolver-2 #3');
// A stated OS wins. A frozen OS beside Version/ can be a Firefox compatibility string.
strictEqual(resolveUA(IOS_SAFARI.replace('18_7', '18_7_8').replace('26.1', '26.0')), 'ios 18.7.8', 'resolver-2 #4');
strictEqual(resolveUA(IOS_SAFARI.replace('18_7', '18_6')), 'ios 15.0', 'resolver-2 #5');
strictEqual(resolveUA(IOS_SAFARI.replace('18_7', '18_6_2')), 'ios 15.0', 'resolver-2 #6');
// Firefox Focus on iPad sends a constant Version/ without `Mobile/`.
const IPAD_FOCUS = IOS_SAFARI.replace('iPhone; CPU iPhone OS', 'iPad; CPU OS').replace('Version/26.1 Mobile/15E148 Safari/604.1', 'Version/26.4 Safari/605.1.15');

strictEqual(resolveUA(IPAD_FOCUS), 'ios 15.0', 'resolver-2 #7');
// Brave before 1.78 sends one string for every iOS of a major version, so only the major version is known.
const BRAVE = {
  '12_4_1': '12.1.2',
  '13_6_1': '13.1.2',
  '14_3': '14.0.2',
  '14_6': '14.1.1',
  '15_5': '15.5',
  '16_1': '16.1',
  '16_6': '16.6',
  '17_0_1': '17.0',
  '17_5': '17.5',
  '17_6_1': '17.6.1',
};
for (const [system, version] of Object.entries(BRAVE)) {
  const brave = IOS_SAFARI.replace('18_7', system).replace('26.1', version);
  strictEqual(resolveUA(brave), `ios ${ Number.parseInt(system, 10) }.0`, `resolver-2 #8: ${ system }`);
  strictEqual(resolveUA(`${ brave } [FBSV/${ system.replaceAll('_', '.') }]`), `ios ${ system.replaceAll('_', '.') }`, `resolver-2 #9: ${ system }`);
}
strictEqual(resolveUA(IOS_SAFARI.replace('18_7', '17_6_1').replace('26.1', '17.6')), 'ios 17.6.1', 'resolver-2 #10');
strictEqual(resolveUA(IOS_CHROME.replace('18_7', '15_5')), 'ios 15.5', 'resolver-2 #11');

// Firefox writes `18_7` as a literal from 147 on, on every device down to iOS 15 - there the token
// is not a lower bound, it is not a signal at all. What is left is the iOS the app installs on: 15.0
// for 147 (`IPHONEOS_DEPLOYMENT_TARGET` of its `Client` target), and it only ever rises
const IOS_FIREFOX = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) FxiOS/147.0 Mobile/15E148 Safari/604.1';

strictEqual(resolveUA(IOS_FIREFOX), 'ios 15.0', 'resolver-4 #3');
strictEqual(resolveUA(IOS_FIREFOX.toLowerCase()), 'ios 15.0', 'resolver-4: lowercase Firefox token');
strictEqual(resolveUA(IOS_FIREFOX.replace('iPhone; CPU iPhone OS', 'iPad; CPU OS')), 'ios 15.0', 'resolver-4 #4');
// Firefox 146 reports the device OS.
strictEqual(resolveUA(IOS_FIREFOX.replace('18_7', '16_7_10').replace('147.0', '146.1')), 'ios 16.7.10', 'resolver-4 #5');
// Firefox Focus writes only its major version and keeps the OS token of the system WebView.
strictEqual(resolveUA(IOS_FIREFOX.replace('18_7', '18_5').replace('147.0', '155')), 'ios 18.5', 'resolver-4 #18');

// the network stack the WebKit runs on says more than the string does: `zstd` in `Accept-Encoding`.
// An app's WKWebView asks for it later than Safari - none on 26.3.1 in Firefox, Chrome or Telegram,
// where Safari already does, and sent by Firefox on 26.6 - so it means a device past 26.3.1
function resolveWith(userAgent, acceptEncoding) {
  const target = resolve({ 'user-agent': userAgent, 'accept-encoding': acceptEncoding });
  return target && `${ target.engine } ${ target.version }`;
}

for (const version of ['18.7', '26.6', '27.2']) {
  const mobile = IOS_SAFARI.replace('26.1', version);
  const duck = `${ mobile } Ddg/${ version }`;
  strictEqual(resolveUA(duck), `ios ${ version }`, 'resolver-4: DuckDuckGo with a frozen OS');
  strictEqual(resolveWith(duck, 'zstd'), `ios ${ version }`, 'resolver-4: DuckDuckGo with zstd');
  strictEqual(resolveUA(duck.replace('18_7', '16_7')), 'ios 16.7', 'resolver-4: stated OS');
  strictEqual(resolveUA(`${ duck } Reader/2.0`), 'ios 15.0', 'resolver-4: Ddg must be the final token');
  strictEqual(resolveUA(`${ mobile } NotDdg/${ version }`), 'ios 15.0', 'resolver-4: Ddg must be a separate token');
  strictEqual(resolveUA(`${ mobile } Ddg/99.0`), 'ios 15.0', 'resolver-4: unrelated app version');
  strictEqual(resolveUA(duck.replace('Mobile/15E148 ', '')), 'ios 15.0', 'resolver-4: missing mobile token');
}

strictEqual(resolveWith(IOS_FIREFOX, 'gzip, deflate, br, zstd'), 'ios 26.2', 'resolver-4 #6');
strictEqual(resolveWith(IOS_FIREFOX, ['gzip, br', 'zstd']), 'ios 26.2', 'resolver-4 #16');
strictEqual(resolveWith(IOS_FIREFOX, ['x'.repeat(1024 - ', zstd'.length), 'zstd']), 'ios 26.2', 'resolver-4: zstd at the field limit');
strictEqual(resolveWith(IOS_FIREFOX, ['zstd', 'x'.repeat(1025 - 'zstd, '.length)]), 'ios 15.0', 'resolver-4 #17');
// parsed, not searched: `zstd;q=0` refuses it, `*` names nothing, and a header past the bound is
// not read at all
strictEqual(resolveWith(IOS_FIREFOX, 'gzip, deflate, br, zstd;q=0'), 'ios 15.0', 'resolver-4 #7');
strictEqual(resolveWith(IOS_FIREFOX, '*'), 'ios 15.0', 'resolver-4 #8');
strictEqual(resolveWith(IOS_FIREFOX, 'gzip, deflate, br'), 'ios 15.0', 'resolver-4 #9');
strictEqual(resolveWith(IOS_FIREFOX, `zstd, ${ 'x'.repeat(2000) }`), 'ios 15.0', 'resolver-4 #10');
// and it lifts any floor the frozen token left - an in-app WebView's as much as Firefox's - but never
// a version the string carries: a stated OS, or Safari's own `Version/`
strictEqual(resolveWith(IOS_SAFARI.replace('Version/26.1 ', ''), 'gzip, deflate, br, zstd'), 'ios 26.2', 'resolver-4 #12');
strictEqual(resolveWith(IOS_SAFARI.replace('Version/26.1 ', ''), 'gzip, deflate, br'), 'ios 18.7', 'resolver-4 #13');
strictEqual(resolveWith(IOS_FIREFOX.replace('18_7', '16_7_10').replace('147.0', '146.1'), 'gzip, deflate, br, zstd'), 'ios 16.7.10', 'resolver-4 #11');
strictEqual(resolveWith(IOS_IN_APP, 'gzip, deflate, br, zstd'), 'ios 13.3.1', 'resolver-4 #14');
strictEqual(resolveWith(IOS_SAFARI.replace('Version/26.1', 'Version/26.0'), 'gzip, deflate, br, zstd'), 'ios 26.0', 'resolver-4 #15');

const IOS_IN_APP_FROZEN = IOS_SAFARI.replace('Version/26.1 ', '');
const IOS_INSTAGRAM = IOS_IN_APP_FROZEN.replace('Safari/604.1', 'Instagram 400.0.0.0.0 (iPhone14,2; iOS 26_6_1; en_US; en-US; scale=3.00) Safari/604.1');
const IOS_FACEBOOK = IOS_IN_APP_FROZEN.replace('Safari/604.1', 'Safari/604.1 [FBAN/FBIOS;FBAV/500.0.0.0.0;FBSV/18.7.3]');

strictEqual(resolveUA(IOS_INSTAGRAM), 'ios 26.6.1', 'resolver-6 #3');
strictEqual(resolveUA(IOS_FACEBOOK), 'ios 18.7.3', 'resolver-6 #4');
// the same segment on an iPad, whose model the app writes the same way
const IPAD_INSTAGRAM = IOS_INSTAGRAM.replace('iPhone; CPU iPhone OS', 'iPad; CPU OS').replace('iPhone14,2', 'iPad13,4');
strictEqual(resolveUA(IPAD_INSTAGRAM), 'ios 26.6.1', 'resolver-6 #5');
strictEqual(resolveUA(IPAD_INSTAGRAM.replace('; iOS ', '; iPadOS ')), 'ios 26.6.1', 'resolver-6: Instagram reports iPadOS');
strictEqual(resolveUA(IOS_SAFARI.replace('Safari/604.1', 'Safari/604.1 [FBAN/FBIOS;FBSV/18.7.3]')), 'ios 18.7.3', 'resolver-6 #6');
strictEqual(resolveUA(IOS_FACEBOOK.replace('18_7', '17_5')), 'ios 17.5', 'resolver-6 #7');
strictEqual(resolveUA(IOS_FACEBOOK.replace('18_7', '26_1').replace('18.7.3', '26.0.1')), 'ios 26.0.1', 'resolver-6 #8');
// `iOS` inside a name of an app's own is not that segment: it has to sit behind a device model
strictEqual(resolveUA(IOS_IN_APP.replace('WKWebView/1', 'GNews iOS/5.104')), 'ios 13.3.1', 'resolver-6 #9');
for (const product of ['Reader-iOS/25.1', 'Reader iOS/25.1']) {
  strictEqual(resolveUA(`${ product } (iPhone; iOS 14.8)`), 'ios 14.8', `resolver-6 #25: ${ product }`);
}

// an in-app WKWebView carries no `Version/` at all. the OS token is all there is, and building a
// version up from it would hand a thin bundle to what may be an old engine
strictEqual(resolveUA(IOS_IN_APP), 'ios 13.3.1', 'resolver-4 #1');

for (const device of ['iOS/14.8; iPhone', 'iPhone;iOS/14.8']) {
  strictEqual(resolveUA(`Mozilla/5.0 (${ device }) AppleWebKit/605.1.15`), 'ios 14.8', `resolver-6: ${ device }`);
}

const webView = 'Mozilla/5.0 (Linux; Android 12; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Version/4.0 Chrome/37.0 Mobile Safari/537.36';
strictEqual(resolveUA(webView), 'android 37.0', 'resolver-6 #33');
strictEqual(resolveUA(webView.replace('Chrome/37', 'Chrome/36')), 'chrome-android 36.0', 'resolver-6 #34');
strictEqual(resolveUA(`${ webView.replace('; wv)', ')') } (app; wv)`), 'chrome-android 37.0', 'resolver-6 #35');
strictEqual(resolveUA(webView.replace('Chrome/37.0', 'YaBrowser/22.4 lite Chrome/92')), 'android 92', 'resolver-6 #36');
strictEqual(resolveUA(webView.replace('Version/4.0 Chrome/37.0', 'Version/100.0')), null, 'resolver-6 #37');
strictEqual(resolveUA(webView.replace('Chrome/37.0', 'Chromium/50.0 Chrome/100.0')), 'android 50.0', 'resolver-6 #38');
strictEqual(resolveUA(webView.replace('Chrome/37.0', 'Chromium/100.0 Chrome/36.0')), 'chrome-android 36.0', 'resolver-6 #39');
strictEqual(resolveUA(`${ webView } OPR/70.0`), 'opera-android 70.0', 'resolver-6 #40');

const tizenTV = 'Mozilla/5.0 (SMART-TV; Linux; Tizen 10.0) AppleWebKit/537.36 SamsungBrowser/9.0 Chrome/130.0 TV Safari/537.36';
strictEqual(resolveUA(tizenTV.replace('Chrome/130.0 ', '')), null, 'resolver-6 #46');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'Tizen 2.4.0')), null, 'resolver-6 #47');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'Tizen')), null, 'resolver-6 #50');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'Tizen 2')), null, 'resolver-6 #51');
const samsungOnChrome = { engine: 'samsung', version: '9.0', alternate: { engine: 'chrome', version: '130.0' } };
deepStrictEqual(resolve({ 'user-agent': tizenTV }), samsungOnChrome, 'resolver-6 #48');
deepStrictEqual(resolve({ 'user-agent': tizenTV.replace('Tizen 10.0', 'Tizen/3.0') }), samsungOnChrome, 'resolver-6: Tizen/3');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'Tizen/2.4')), null, 'resolver-6: Tizen/2');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'tizen 2.4')), null, 'resolver-6: lowercase Tizen');
strictEqual(resolveUA(tizenTV.replace('Tizen 10.0', 'Tizen/2.4').replace('SamsungBrowser/9.0 ', '')), 'chrome 130.0', 'resolver-6: Chrome on Tizen');
const samsungDesktop = tizenTV.replace('SMART-TV; Linux; Tizen 10.0', 'X11; Linux x86_64').replace(' TV ', ' ');
deepStrictEqual(resolve({ 'user-agent': `${ samsungDesktop } Citizen/2.0` }), samsungOnChrome, 'resolver-6 #52');
strictEqual(resolveUA(`Citizen/10.0 ${ tizenTV.replace('Tizen 10.0', 'Tizen 2') }`), null, 'resolver-6 #53');

// the engines the compat data counts separately on Android
strictEqual(resolveUA(CHROME), 'chrome 143.0.0.0', 'identify desktop Chrome');
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/143.0.0.0 Mobile Safari/537.36'), 'chrome-android 143.0.0.0', 'identify Chrome on Android');
strictEqual(resolveUA('Mozilla/5.0 (Android 14; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0'), 'firefox-android 140.0', 'identify Firefox on Android');
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/140.0.0.0 Mobile Safari/537.36 OPR/95.0.0.0'), 'opera-android 95.0.0.0', 'identify Opera on Android');
// and with no Chromium token at all, on the WebKit of an old Android, its own token is the version
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 4.2.2) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 '
  + 'Mobile Safari/534.30 OPR/24.0'), 'opera-android 24.0', 'identify Opera on Android without a Chromium token');
strictEqual(resolveUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'), 'edge 143.0.0.0', 'identify desktop Edge');
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S928B) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) SamsungBrowser/28.0 Chrome/136.0.0.0 Mobile Safari/537.36'), 'samsung 28.0', 'identify Samsung Internet');
const edgeHTML = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/70.0.3538.102 Safari/537.36 Edge/18.19042 Focus/1.0';
strictEqual(resolveUA(edgeHTML), null, 'resolver-7: EdgeHTML cannot fall back to Chromium');
strictEqual(resolveUA(edgeHTML.toLowerCase()), null, 'resolver-7: lowercase EdgeHTML');
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14; Trident A75) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/143.0.0.0 Mobile Safari/537.36'), 'chrome-android 143.0.0.0', 'resolver-7: Trident in a device name');
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14; Razer Edge 5G) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/143.0.0.0 Mobile Safari/537.36'), 'chrome-android 143.0.0.0', 'resolver-7 #1');
// https://unpkg.com/top-user-agents@2.1.134/src/index.json
// License: https://unpkg.com/top-user-agents@2.1.134/LICENSE.md
strictEqual(resolveUA('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 '
  + '(KHTML, like Gecko) Version/26.2 Safari/605.1.15'), 'safari 26.2', 'identify desktop Safari');
strictEqual(resolveUA(IE), 'ie 11.0', 'resolver-6 #26');

// the Quest UA ends in `SamsungBrowser/4.0`, which a parser that does not know the headset reads
// as Samsung Internet 4.0 - a decade-old engine for a current device
strictEqual(resolveUA('Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'OculusBrowser/39.0.0.0.0 SamsungBrowser/4.0 Chrome/136.0.0.0 VR Safari/537.36'), 'quest 39.0.0.0.0', 'resolver-6 #27');

// a Chromium build under a name of its own - an in-app Android WebView, a derivative browser. the
// `Chrome/` token is the engine's own version, so it outweighs the name we did not recognize
strictEqual(resolveUA('Mozilla/5.0 (Linux; Android 14; SM-A155F Build/UP1A) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Version/4.0 Chrome/139.0.7258.158 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0.0.42.76;]'), 'chrome-android 139.0.7258.158', 'resolver-6 #28');
strictEqual(resolveUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) '
  + 'Chrome/128.0.0.0 YaBrowser/24.10.0 Safari/537.36'), 'chrome 128.0.0.0', 'resolver-6 #29');
for (const token of ['Chromium', 'HeadlessChrome']) {
  strictEqual(resolveUA(`Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 ${ token }/130.0 Safari/537.36`), 'chrome 130.0', `resolver-6: ${ token }`);
}
deepStrictEqual(resolve({ 'user-agent': tizenTV.replace('Chrome/', 'chrome/') }), samsungOnChrome, 'resolver-6: lowercase Chrome');
// LG spells the token `Chr0me/` on its televisions, and it is the Chromium the set runs all the same
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/TV.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
const LG_WEBOS = 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chr0me/38.0.2125.122 '
  + 'Safari/537.36 LG Browser/8.00.00(LGE; 49UJ634V-ZD; 05.80.50; 1; DTV_W17P); webOS.TV-2017; '
  + 'LG NetCast.TV-2013 Compatible (LGE, 49UJ634V-ZD, wired)';

strictEqual(resolveUA(LG_WEBOS), 'chrome 38.0.2125.122', 'resolver-6 #30');
strictEqual(resolveUA(LG_WEBOS.replace('Chr0me/38.0.2125.122', 'QtWebEngine/5.2.1 Chr0me/53.0.2785.34')), 'chrome 53.0.2785.34', 'resolver-6 #31');
// and only that spelling: a token that merely ends in the word is not the engine's
strictEqual(resolveUA(LG_WEBOS.replace('Chr0me/', 'XChr0me/')), null, 'resolver-6 #32');

// Goanna is an engine of its own - forked from the Gecko of Firefox 52 and backported to since -
// and the compat data has no row for it. The `Firefox/68.9` beside it is a compatibility claim, and
// read as Firefox it hands a thin bundle to an engine that is not that Firefox - Mypal is what
// Windows XP runs today
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/GoannaPaleMoon.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
const GOANNA = 'Mozilla/5.0 (Windows NT 5.1; rv:68.9) Gecko/20100101 Goanna/4.5 Firefox/68.9 Mypal/28.9.1';

strictEqual(resolveUA(GOANNA), null, 'resolver-6 #10');
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/GoannaPaleMoon.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
strictEqual(resolveUA('Mozilla/5.0 (X11; Linux x86_64; rv:60.9) Gecko/20100101 Goanna/4.1 Firefox/60.9 '
  + 'Basilisk/20190327'), null, 'resolver-6 #11');
// These compatibility tokens describe another engine. Ladybird has compat data but no visitor index.
strictEqual(resolveUA(CHROME.replace('Chrome/', 'Ladybird/1.0 Chrome/')), null, 'resolver-6 #18');
strictEqual(resolveUA('Mozilla/5.0 (Android 14; Mobile; rv:140.0) Servo/1.0 Firefox/140.0'), null, 'resolver-6 #19');
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/SpecialBrowsers.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
strictEqual(resolveUA('Mozilla/5.0 () EkiohFlow/6.1.0.37151 Flow/6.1.0 (like Gecko Firefox/89.0 rv:89.0)'), null, 'resolver-6 #20');
for (const name of ['ArcticFox/46.4', 'Mypal/74.1.4', 'PaleMoon/25.8.1', 'Waterfox/109.0']) {
  strictEqual(resolveUA(`Mozilla/5.0 (Windows NT 5.1; rv:52.9) Gecko/20100101 Firefox/52.9 ${ name }`), null, `resolver-6 #56: ${ name }`);
}
// Midori 0.x claims a foreign Chrome on an old WebKit, while later versions add their name to an honest string.
strictEqual(resolveUA(`${ CHROME } Midori/0.5`), null, 'resolver-6 #57');

// a Gecko browser under a name nothing knows still carries the engine's own version in `rv:`, the
// way a Chromium carries its token - and on Android the row is the mobile one
// - though before Firefox 4 Gecko counted on its own, and `rv:2.0` is Firefox 4, so that one reads low
// https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/tests/test_ua.yaml
// License: https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/LICENSE
const ICECAT = 'Mozilla/5.0 (X11; Linux x86_64; rv:2.0) Gecko/20110417 IceCat/4.0';

strictEqual(resolveUA(ICECAT), 'firefox 2.0', 'resolver-6 #13');
strictEqual(resolveUA(ICECAT.replace('rv:2.0', 'rv:140.0').replace('IceCat/4.0', 'IceCat/140.0')), 'firefox 140.0', 'resolver-6 #21');
strictEqual(resolveUA('Mozilla/5.0 (Android 14; Mobile VR; rv:140.0) Gecko/140.0 Wolvic/1.8'), 'firefox-android 140.0', 'resolver-6 #14');
// SeaMonkey controls both the rv: and Firefox/ compatibility versions.
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/Additional-Tests.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
strictEqual(resolveUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:60.0) Gecko/20100101 Firefox/60.0 SeaMonkey/2.53.9'), null, 'resolver-6 #15');
// but only beside a `Gecko/` token Gecko could have written - its build date or its version.
// `Gecko/2000000000` is neither, and the `rv:12.3` in front of it sits on an Iceape 1.1.5, a Gecko
// 1.8 - the string was rewritten, and nothing in it says which engine is underneath
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/Ubuntu.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
strictEqual(resolveUA('Mozilla/5.0 (X11; Linux i686; en; rv:12.3) Gecko/2000000000 Iceape/1.1.5 '
  + '(Ubuntu-1.1.5-1ubuntu0.7.10)'), null, 'resolver-6 #16');
// and the `like Gecko` of Internet Explorer 11 is no Gecko token at all
strictEqual(resolveUA('Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko'), 'ie 11.0', 'resolver-6 #17');
strictEqual(resolveUA('Mozilla/5.0 (Windows NT 10.0; Trident/8.0)'), null, 'resolver-6 #58');

// and a Firefox is still a Firefox: the rule is the token, not the `rv:` or the name
strictEqual(resolveUA(GOANNA.replace(' Goanna/4.5', '').replace(' Mypal/28.9.1', '')), 'firefox 68.9', 'resolver-6 #12');
strictEqual(resolveUA(GOANNA.replace('Goanna/4.5', 'Goanna/dev').replace(' Mypal/28.9.1', '')), 'firefox 68.9', 'resolver-6 #59');

// a Mac string with no `Version/` - a WKWebView in a Mac app, or an iPad app, whose WKWebView sends
// the Mac string by default - still carries the WebKit build, and `605.1.15` is the one WebKit froze
// the token at from Safari 11.1 and iOS 11.3 on: 11.0.2 was `604.4.7`. That is a lower bound, and
// the iPad row travels with it as for any Mac string
// https://unpkg.com/top-user-agents@2.1.134/src/index.json
// License: https://unpkg.com/top-user-agents@2.1.134/LICENSE.md
const MAC_WEBVIEW = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';

deepStrictEqual(resolve({ 'user-agent': MAC_WEBVIEW }), { engine: 'safari', version: '11.1', alternate: { engine: 'ios', version: '11.1' } }, 'resolver-8 #1');
const macFallback = `${ MAC_WEBVIEW } Version/26.2 Safari/605.1.15 Ddg/26.2`;
strictEqual(resolveUA(macFallback), 'safari 26.2', 'resolver-8: read a complete Safari version token');
strictEqual(resolveUA(macFallback.replace('Version/', 'AppVersion/')), 'safari 11.1', 'resolver-8: ignore an app version in the Safari fallback');
strictEqual(resolveUA(macFallback.replace('AppleWebKit/', 'ExtraAppleWebKit/')), null, 'resolver-8: reject a prefixed WebKit token');
strictEqual(resolveUA(macFallback.replace('605.1.15', '605.1.150')), null, 'resolver-8: reject a longer WebKit build');
const macSafari = `${ MAC_WEBVIEW } Version/26.4 Safari/605.1.15`;
deepStrictEqual(
  resolve({ 'user-agent': macSafari, 'accept-encoding': 'gzip, zstd' }),
  { engine: 'safari', version: '26.4', alternate: { engine: 'ios', version: '26.2' } },
  'matcher-3 #3',
);
strictEqual(resolveUA(macSafari.replaceAll('605.1.15', '604.4.7').replace('Version/26.4', 'Version/11.0.2')), null, 'resolver-8: macOS Safari needs the frozen WebKit build');
strictEqual(resolveUA(`${ MAC_WEBVIEW } MailMaster/4.17.24.1344`), 'safari 11.1', 'resolver-8 #2');
// a `Version/` Safari wrote is still the answer, and one an app wrote below the floor is not
strictEqual(resolveUA(`${ MAC_WEBVIEW } Version/26.2 Safari/605.1.15`), 'safari 26.2', 'resolver-8 #3');
strictEqual(resolveUA(`${ MAC_WEBVIEW } Version/2.0 Safari/605.1.15`), 'safari 11.1', 'resolver-8 #4');
// an older build says nothing of the kind, and a build is not a Safari version to be read as one
strictEqual(resolveUA(MAC_WEBVIEW.replace('605.1.15', '604.4.7')), null, 'resolver-8 #5');

// Chrome 69-71 and DuckDuckGo 7.12-7.24 send these strings from iOS 10, asked for the desktop site.
for (const [system, version, ios] of [['10_13_5', '11.1.1', '10.0'], ['10_14', '12.0', '10.0'], ['10_14', '12.0.1', '11.1']]) {
  const userAgent = `${ MAC_WEBVIEW.replace('10_15_7', system) } Version/${ version } Safari/605.1.15`;
  deepStrictEqual(resolve({ 'user-agent': userAgent }), { engine: 'safari', version, alternate: { engine: 'ios', version: ios } }, `matcher-3 #6: Safari ${ version } on macOS ${ system }`);
}
for (const platform of ['Unknown; FreeBSD', 'Windows NT 6.1; Win64; x64', 'Windows; Win64; x64', 'X11; Linux x86_64']) {
  const qt = `Mozilla/5.0 (${ platform }) AppleWebKit/602.1 (KHTML, like Gecko) Qt/5.15.8 Version/10.0 Safari/602.1`;
  strictEqual(resolveUA(qt), null, `resolver-8: QtWebKit on ${ platform }`);
  strictEqual(resolveUA(qt.replaceAll('602.1', '605.1.15')), 'safari 11.1', `resolver-8: known QtWebKit on ${ platform }`);
}

// WebKitGTK writes a `Version/` above any Safari. A console on the same WebKit reports its own version.
const LINUX_WEBKIT = `${ MAC_WEBVIEW.replace('Macintosh; Intel Mac OS X 10_15_7', 'X11; Linux x86_64') } Version/60.5 Safari/605.1.15`;

deepStrictEqual(resolve({ 'user-agent': LINUX_WEBKIT }), { engine: 'safari', version: '11.1' }, 'resolver-8 #6');
strictEqual(resolveUA(LINUX_WEBKIT.replace('X11; Linux x86_64', 'PlayStation; PlayStation 5/2.50').replace('60.5', '17.0')), 'safari 17.0', 'resolver-8 #7');
for (const platform of ['X11', 'Linux', 'Windows']) {
  const webkit = LINUX_WEBKIT.replace('X11; Linux x86_64', platform);
  strictEqual(resolveUA(webkit), 'safari 11.1', `resolver-8: frozen WebKit on ${ platform }`);
  strictEqual(resolveUA(webkit.replace('AppleWebKit/605.1.15', 'AppleWebKit/604.1')), null, `resolver-8: other WebKit on ${ platform }`);
}
strictEqual(resolveUA(`${ LINUX_WEBKIT } Midori/6`), 'safari 11.1', 'resolver-8 #8');

// every failure to identify leads to the baseline, never past it. a confident wrong answer costs a
// missing module; "I do not know" costs a few kilobytes
// https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/analyzer/src/main/resources/UserAgents/Robot-Imitators.yaml
// License: https://github.com/nielsbasjes/yauaa/blob/ee9cb426330bcf01483cd20dacb1610e44e1f4e8/LICENSE
strictEqual(resolveUA('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), null, 'resolver-1 #1');
strictEqual(resolveUA('x'), null, 'resolver-1 #2');
// bowser throws on an empty user agent, which is a visitor, not an incident
strictEqual(resolveUA(''), null, 'resolver-1 #3');
strictEqual(resolve({}), null, 'resolver-1 #4');

// the OS token is read out of the string, so what it matches has to be the token and not a word that
// ends in one: `KaiOS/1.0` carries `iOS/1.0` inside it, and a phone running Gecko would be answered
// with a WebKit version. the parser is a port, so the case can be built rather than waited for
const onKaiOS = createResolver({
  parseUserAgent: () => ({ browser: { name: 'Firefox', version: '37.0' }, os: { name: 'iOS', version: null } }),
});

// https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/tests/test_device.yaml
// License: https://github.com/ua-parser/uap-core/blob/73e7340c3ed8055051607b296bf46ead7aa5f19e/LICENSE
deepStrictEqual(
  onKaiOS({ 'user-agent': 'Mozilla/5.0 (Mobile; ALCATEL40440; rv:37.0) Gecko/37.0 Firefox/37.0 KaiOS/1.0' }),
  { engine: 'firefox', version: '37.0' },
  'resolver-6 #1',
);
// and a real iOS string still resolves through the same branch
const onIOS = createResolver({
  parseUserAgent: () => ({ browser: { name: 'Safari', version: null }, os: { name: 'iOS', version: null } }),
});

deepStrictEqual(
  onIOS({ 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 13.3.1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)' }),
  { engine: 'ios', version: '13.3.1' },
  'resolver-6 #2',
);

strictEqual(resolve(undefined), null, 'resolver-1 #5');

let parsed = 0;
const bounded = createResolver({
  parseUserAgent(value) {
    parsed++;
    return parseUserAgent(value);
  },
});
const atLimit = CHROME.padEnd(1024);
deepStrictEqual(bounded({ 'user-agent': atLimit }), { engine: 'chrome', version: '143.0.0.0' }, 'resolver-1: accept 1024 characters');
strictEqual(parsed, 1, 'resolver-1: parse a valid user agent at the limit');
strictEqual(bounded({ 'user-agent': `${ atLimit }x` }), null, 'resolver-1 #7: reject 1025 characters');
strictEqual(bounded({ 'user-agent': [CHROME] }), null, 'resolver-1: reject an array');
strictEqual(parsed, 1, 'resolver-1: reject invalid headers before parsing');
// and a user agent of an ordinary length is still read - real ones are far below the bound
strictEqual(resolveUA(`${ CHROME } ${ 'x'.repeat(700) }`), 'chrome 143.0.0.0', 'resolver-1 #8');

// the parser is raw material, not the answer: whatever it fails to say, the resolver says nothing
const blind = createResolver({ parseUserAgent: () => null });
const nameless = createResolver({
  parseUserAgent: () => ({ browser: { name: 'Chrome', version: null }, os: { name: 'Windows', version: null } }),
});

strictEqual(blind({ 'user-agent': IOS_SAFARI }), null, 'resolver-1 #6');
strictEqual(nameless({ 'user-agent': 'whatever' }), null, 'resolver-7: a named browser needs a version');
