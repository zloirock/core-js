import Bowser from 'bowser';

export default function parseUserAgent(userAgent) {
  try {
    const { browser, os } = Bowser.parse(userAgent);
    return {
      browser: { name: browser.name ?? null, version: browser.version ?? null },
      os: { name: os.name ?? null, version: os.version ?? null },
    };
  } catch {
    // Bowser rejects an empty user agent. The resolver treats it as unknown.
    return null;
  }
}
