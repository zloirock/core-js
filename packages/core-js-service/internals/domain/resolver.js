import { HEADER_LIMIT } from '../../config.js';
import parseAcceptEncoding from './accept-encoding.js';
import { compareVersions, isChromiumWebViewVersion, toTarget } from './target.js';

// Map Bowser browser names to compat engine names.
const ENGINES = new Map([
  ['android browser', 'android'],
  ['chrome', 'chrome'],
  ['chromium', 'chrome'],
  ['firefox', 'firefox'],
  ['internet explorer', 'ie'],
  ['microsoft edge', 'edge'],
  ['opera', 'opera'],
  ['safari', 'safari'],
  ['samsung internet for android', 'samsung'],
]);

const ON_ANDROID = new Map([
  ['chrome', 'chrome-android'],
  ['chromium', 'chrome-android'],
  ['firefox', 'firefox-android'],
  ['opera', 'opera-android'],
]);

// iOS and Quest are identified by platform and product tokens.
export const RESOLVABLE_ENGINES = new Set([...ENGINES.values(), ...ON_ANDROID.values(), 'ios', 'quest']);

// A bare iOS version belongs to a platform field. App product names can end in iOS.
const IOS_SYSTEM_TOKEN = /(?:\bcpu os|\biphone os|[(;]\s*ios)[ /](?<version>\d+(?:[._]\d+)*)|os (?<like>\d+(?:[ ._]\d+)*) like mac os x/i;
// Frozen iOS tokens establish a lower bound for WebKit.
const FROZEN_IOS_VERSIONS = new Set(['18.6', '18.6.2', '18.7']);
// Accept an app-reported `iOS` field after a device model. Facebook uses `FBSV/`.
const REPORTED_IOS_TOKEN = /\bFBSV\/(?<facebook>\d+(?:\.\d+)*)|\((?:iPad|iPhone)\d+,\d+; (?:iOS|iPadOS) (?<model>\d+(?:_\d+)*);/;
// Read Safari's version after the platform group to exclude app versions.
const IOS_SAFARI_VERSION_TOKEN = /\)\s*version\/(?<version>\d+(?:\.\d+)*)/i;
const APPLE_DEVICE = /\blike mac os x\b/i;
const IOS_BROWSER_TOKEN = /\b(?:crios|edgios|fxios|opios)\/\d/i;
// Firefox 147+ reports a fixed OS token. Use its supported iOS floor.
// Focus reports the device OS and writes only its major app version.
const FIREFOX_IOS_TOKEN = /\bfxios\/(?<version>\d+)\./i;
const FIREFOX_IOS_LITERAL_SINCE = 147;
const FIREFOX_IOS_FLOOR = '15.0';
// Brave before 1.78 sends one fixed pair of iOS and Safari versions for each iOS major version.
const BRAVE_IOS_VERSIONS = new Map([
  ['12.4.1', '12.1.2'],
  ['13.6.1', '13.1.2'],
  ['14.3', '14.0.2'],
  ['14.6', '14.1.1'],
  ['15.5', '15.5'],
  ['16.1', '16.1'],
  ['16.6', '16.6'],
  ['17.0.1', '17.0'],
  ['17.5', '17.5'],
  ['17.6.1', '17.6.1'],
]);
// Use explicit `zstd` support as a conservative iOS version signal.
export const ZSTD_IOS_SINCE = '26.2';

const SAFARI_VERSION_TOKEN = /\bVersion\/(?<version>\d+(?:\.\d+)*)\s+Safari\/\d/;
// The frozen AppleWebKit build establishes a minimum Safari version.
const FROZEN_WEBKIT = /\bapplewebkit\/605\.1\.15\b/i;
const FROZEN_WEBKIT_SINCE = '11.1';

// Chrome 69-71 and DuckDuckGo 7.12-7.24 send these pairs of macOS and Safari versions from iOS 10 in desktop mode.
const IOS_10_DESKTOP_VERSIONS = new Map([['10.13.5', '11.1.1'], ['10.14', '12.0']]);
// QtWebKit, WebKitGTK and WPE can claim a newer Safari version than their engine supports.
const NON_APPLE_PLATFORM_TOKEN = /\b(?:linux\b|windows\b|x11\b|qt\/\d)/i;

// Some LG televisions spell the Chromium token `Chr0me/`.
const CHROMIUM_TOKEN = /\bchr[0o]me\/(?<version>\d+(?:\.\d+)*)/i;
const WEBVIEW_PLATFORM = /^[^(]*\([^()]*(?:\([^()]*\)[^()]*)*;\s*wv\)/;
const SAMSUNG_BROWSER_TOKEN = /\bsamsungbrowser\/(?<version>\d+(?:\.\d+)*)/i;
// Bowser also matches the end of product names such as Citizen/2.0.
const TIZEN_TOKEN = /\btizen\b(?:[\s/](?<major>\d+))?/i;
// EdgeHTML advertises a Chrome version for compatibility.
const EDGE_HTML_TOKEN = /\bedge\/\d/i;
// Accept `rv:` only with a Gecko version or build date.
const GECKO_TOKEN = /\brv:(?<version>\d+(?:\.\d+)*)(?:[a-z]\w*)?\) Gecko\/(?<build>\d+(?:\.\d+)*)/;
const GECKO_BUILD_DATE = /^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:\d{2})?$/;
// Trident identifies the IE engine even when compatibility view reports an older `MSIE` version.
const TRIDENT_TOKEN = /\bTrident\/(?<version>\d+\.\d+)/;
const TRIDENT_IE = new Map([['4.0', '8'], ['5.0', '9'], ['6.0', '10'], ['7.0', '11']]);
// Quest user agents also report `SamsungBrowser/`, so prefer `OculusBrowser/`.
const QUEST_TOKEN = /\bOculusBrowser\/(?<version>\d+(?:\.\d+)*)/;
// These tokens identify untracked engines that advertise another browser for compatibility.
const UNTRACKED_ENGINE_TOKEN = /\b(?:(?:arcticfox|ekiohflow|goanna|ladybird|mypal|palemoon|seamonkey|servo|waterfox)\/\d|midori\/0\.)/i;

export default function createResolver({ parseUserAgent }) {
  return function resolve(headers, acceptedEncodings) {
    const userAgent = headers?.['user-agent'];

    if (typeof userAgent != 'string' || !userAgent || userAgent.length > HEADER_LIMIT) return null;

    const parsed = parseUserAgent(userAgent);

    if (parsed === null || UNTRACKED_ENGINE_TOKEN.test(userAgent)) return null;

    const browser = parsed.browser.name?.toLowerCase() ?? null;
    const system = parsed.os.name?.toLowerCase() ?? null;

    // A confirmed Apple device without a usable iOS version falls back to the baseline.
    if (system === 'ios') {
      const target = onIOS(userAgent, asksForZstd(headers, acceptedEncodings));

      if (target !== null || APPLE_DEVICE.test(userAgent)) return target;
    }

    // iOS-specific browser tokens can appear in desktop user agents.
    if (IOS_BROWSER_TOKEN.test(userAgent)) {
      return toTarget('ios', FROZEN_WEBKIT.test(userAgent) ? FROZEN_WEBKIT_SINCE : '');
    }

    const chromiumEngine = system === 'android' ? 'chrome-android' : 'chrome';
    const engine = (system === 'android' ? ON_ANDROID.get(browser) : null) ?? ENGINES.get(browser);
    // A device model such as `Trident A75` can yield a browser name without a version.
    const named = engine === undefined ? null : toTarget(engine, parsed.browser.version ?? '');
    const identified = engineOverride(userAgent, named) ?? named ?? fallbackTarget(userAgent, system, chromiumEngine);

    if (system === 'macos' && (identified === null || identified.engine === 'safari')) {
      if (!FROZEN_WEBKIT.test(userAgent)) return null;
      return onMac(userAgent, parsed.os.version, identified?.version, asksForZstd(headers, acceptedEncodings));
    }

    if (identified === null) return null;

    if (identified.engine === 'safari' && NON_APPLE_PLATFORM_TOKEN.test(userAgent)) {
      return FROZEN_WEBKIT.test(userAgent) ? toTarget('safari', FROZEN_WEBKIT_SINCE) : null;
    }

    // A legacy Android Browser Version/ token cannot establish a Chromium version.
    if (identified.engine === 'android' && isChromiumWebViewVersion(identified.version)) return null;

    if (identified.engine === 'chrome' || identified.engine === 'chrome-android') {
      const chromium = CHROMIUM_TOKEN.exec(userAgent)?.groups.version;
      if (chromium !== undefined) {
        const version = lowerVersion(identified.version, chromium);
        const webView = identified.engine === 'chrome-android' && WEBVIEW_PLATFORM.test(userAgent);
        return toTarget(webView && isChromiumWebViewVersion(version) ? 'android' : identified.engine, version);
      }
    }

    if (system === 'android' && identified.engine === 'samsung' && WEBVIEW_PLATFORM.test(userAgent)) {
      // Bowser can mistake the WebView's Version/4.0 for the Samsung Internet version.
      const samsung = SAMSUNG_BROWSER_TOKEN.exec(userAgent);
      if (samsung) identified.version = samsung.groups.version;
    }

    const chromium = chromiumUnder(identified, userAgent, chromiumEngine);
    // Tizen 2.x TVs run WebKit. SamsungBrowser alone cannot establish Chromium support on Tizen.
    if (system === 'tizen' && identified.engine === 'samsung') {
      const tizen = TIZEN_TOKEN.exec(userAgent);
      if (tizen && (chromium === null || Number(tizen.groups.major ?? 0) < 3)) return null;
    }

    return alsoOn(identified, chromium);
  };
}

function lowerVersion(one, other) {
  return compareVersions(one, other) <= 0 ? one : other;
}

function iosVersion(userAgent, zstd) {
  const appleDevice = APPLE_DEVICE.test(userAgent);
  const { version, like } = IOS_SYSTEM_TOKEN.exec(userAgent)?.groups ?? {};
  const system = (version ?? like)?.replaceAll(/[ _]/g, '.');
  const stated = /^\d/.test(system) && !FROZEN_IOS_VERSIONS.has(system) ? system : undefined;
  const { facebook, model } = REPORTED_IOS_TOKEN.exec(userAgent)?.groups ?? {};
  const safari = appleDevice ? IOS_SAFARI_VERSION_TOKEN.exec(userAgent)?.groups.version : undefined;
  const duckDuckGo = safari && userAgent.includes(' Mobile/') && userAgent.endsWith(` Ddg/${ safari }`);
  const reported = facebook ?? model?.replaceAll('_', '.') ?? (duckDuckGo ? safari : undefined);

  if (stated !== undefined && reported !== undefined) return lowerVersion(stated, reported);

  if (safari !== undefined && BRAVE_IOS_VERSIONS.get(system) === safari) return `${ Number.parseInt(system, 10) }.0`;

  if (stated !== undefined || reported !== undefined) return stated ?? reported;

  if (!FROZEN_IOS_VERSIONS.has(system)) return safari;

  // Firefox can send the mobile Safari string with both the OS and Version/ fixed.
  if (safari !== undefined) return lowerVersion(safari, zstd ? ZSTD_IOS_SINCE : FIREFOX_IOS_FLOOR);

  return zstd ? ZSTD_IOS_SINCE : system;
}

function asksForZstd(headers, acceptedEncodings = parseAcceptEncoding(headers['accept-encoding'])) {
  return acceptedEncodings?.get('zstd') > 0;
}

function onIOS(userAgent, zstd) {
  const firefoxMajor = Number(FIREFOX_IOS_TOKEN.exec(userAgent)?.groups.version);

  // The mobile user agent of Firefox 20 hardcodes iOS 13.0 on devices down to iOS 11.4.
  if (firefoxMajor === 20) return toTarget('ios', '11.4');
  if (firefoxMajor >= FIREFOX_IOS_LITERAL_SINCE) {
    return toTarget('ios', zstd ? ZSTD_IOS_SINCE : FIREFOX_IOS_FLOOR);
  }

  return toTarget('ios', iosVersion(userAgent, zstd));
}

function onMac(userAgent, system, namedVersion, zstd) {
  const reported = namedVersion ?? SAFARI_VERSION_TOKEN.exec(userAgent)?.groups.version;
  const safari = reported !== undefined && compareVersions(reported, FROZEN_WEBKIT_SINCE) >= 0 ? reported : FROZEN_WEBKIT_SINCE;
  // Firefox on iPad can send the macOS Safari string with a fixed Version/.
  const webkitFloor = IOS_10_DESKTOP_VERSIONS.get(system) === safari ? '10.0' : FROZEN_WEBKIT_SINCE;
  const iosFloor = zstd ? ZSTD_IOS_SINCE : webkitFloor;
  return alsoOn(toTarget('safari', safari), toTarget('ios', lowerVersion(safari, iosFloor)));
}

function engineOverride(userAgent, named) {
  const quest = QUEST_TOKEN.exec(userAgent)?.groups.version;

  if (quest !== undefined) return toTarget('quest', quest);

  const trident = TRIDENT_IE.get(TRIDENT_TOKEN.exec(userAgent)?.groups.version);

  if (trident === undefined || (named?.engine === 'ie' && compareVersions(named.version, trident) >= 0)) return null;

  return toTarget('ie', trident);
}

function fallbackTarget(userAgent, system, chromiumEngine) {
  const chromium = CHROMIUM_TOKEN.exec(userAgent)?.groups.version;

  if (chromium !== undefined && !EDGE_HTML_TOKEN.test(userAgent)) return toTarget(chromiumEngine, chromium);

  const gecko = GECKO_TOKEN.exec(userAgent)?.groups;

  if (gecko !== undefined && (gecko.build.includes('.') || GECKO_BUILD_DATE.test(gecko.build))) {
    return toTarget(system === 'android' ? 'firefox-android' : 'firefox', gecko.version);
  }
  return null;
}

function chromiumUnder(target, userAgent, chromiumEngine) {
  if (target.engine.startsWith('chrome') || EDGE_HTML_TOKEN.test(userAgent)) return null;

  const chromium = CHROMIUM_TOKEN.exec(userAgent)?.groups.version;

  return chromium === undefined ? null : toTarget(chromiumEngine, chromium);
}

function alsoOn(target, other) {
  return other === null ? target : { ...target, alternate: other };
}
