import Bowser from 'bowser';

export default function parseUserAgent(userAgent) {
  try {
    // Defer parsing so Bowser skips the unused platform and engine.
    const parser = Bowser.getParser(userAgent, true);
    const browser = parser.getBrowser();
    const os = parser.getOS();
    return {
      browser: { name: browser.name ?? null, version: browser.version ?? null },
      os: { name: os.name ?? null, version: os.version ?? null },
    };
  } catch {
    // Bowser rejects an empty user agent. The resolver treats it as unknown.
    return null;
  }
}
