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
  | 'phantom'
  | 'quest'
  | 'react-native'
  | 'rhino'
  | 'safari'
  | 'samsung'
  | 'yandex-android'
  /** `chrome-android` alias */
  | 'and_chr'
  /** `firefox-android` alias */
  | 'and_ff'
  /** `ie` alias */
  | 'ie_mob'
  /** `ios` alias */
  | 'ios_saf'
  /** `opera-android` alias */
  | 'op_mob'
  /** `quest` alias */
  | 'oculus'
  /** `react-native` alias */
  | 'react'
  /** `react-native` alias */
  | 'reactnative'
  /** @deprecated use `opera-android` instead */
  | 'opera_mobile'
  /** `yandex-android` alias */
  | 'ya_android';

export type TargetVersion = string;
