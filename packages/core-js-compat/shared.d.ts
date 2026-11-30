export type EntryName = string;

export type ModuleName = string;

export type Target =
  | 'android'
  | 'bun'
  | 'chrome'
  | 'chrome-android'
  | 'cloudflare'
  | 'deno'
  | 'edge'
  | 'electron'
  | 'firefox'
  | 'firefox-android'
  | 'gas'
  | 'hermes'
  | 'ie'
  | 'ios'
  | 'ladybird'
  | 'node'
  | 'opera'
  | 'opera-android'
  | 'quest'
  | 'react-native'
  | 'rhino'
  | 'safari'
  | 'samsung'
  | 'yandex-android';

/** engine names accepted in a targets object in addition to `Target`, resolved to the engine they stand for */
export type TargetAlias =
  /** `chrome-android` alias */
  | 'and_chr'
  /** `firefox-android` alias */
  | 'and_ff'
  /** `chrome-android` alias */
  | 'chromeandroid'
  /** `ie` alias */
  | 'explorer'
  /** `ie` alias */
  | 'explorermobile'
  /** `firefox` alias */
  | 'ff'
  /** `firefox-android` alias */
  | 'firefoxandroid'
  /** `firefox` alias */
  | 'fx'
  /** `ie` alias */
  | 'ie_mob'
  /** `ios` alias */
  | 'ios_saf'
  /** `quest` alias */
  | 'oculus'
  /** `opera-android` alias */
  | 'op_mob'
  /** `opera-android` alias */
  | 'opera_mobile'
  /** `opera-android` alias */
  | 'operamobile'
  /** `react-native` alias */
  | 'react'
  /** `react-native` alias */
  | 'reactnative'
  /** `yandex-android` alias */
  | 'ya_android';

export type TargetVersion = string;
