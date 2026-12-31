# Browser selection

## Identification

- **resolver-1** - Return `null` for a missing, malformed, oversized or unrecognized user agent. Use the baseline whenever identification fails.
- **resolver-2** - Choose a conservative iOS lower bound. Prefer stated or app-reported versions over frozen compatibility tokens. If both sources are usable, take the lower version. For a fixed OS and Safari version pair used by Brave without an independent app report, rely only on the OS major version.
- **resolver-3** - A major version alone establishes only that floor for Chrome and Firefox on desktop and Android.
- **resolver-4** - Frozen iOS and Safari tokens can represent Firefox or a WebView. Use the matching trailing `Ddg/` version for mobile DuckDuckGo. For indistinguishable Safari and Firefox strings require explicit positive quality for `zstd` to raise the floor. Preserve the visitor's encoding signal through proxies.
- **resolver-5** - Map iOS browsers to iOS, including desktop-shaped UAs with iOS product tokens. Require a reliable WebKit bound on that path.
- **resolver-6** - Use Bowser for the browser and OS family. Read the iOS version from the original UA because Bowser can substitute a browser version for a frozen OS token. Check the original UA for engine overrides, untracked browsers, embedded WebViews and compatibility tokens. For SamsungBrowser on Tizen, require Tizen 3 or later and a Chromium token. Keep the token rules in [resolver.js](../internals/domain/resolver.js) and [their tests](../../../tests/service/resolver.mjs).
- **resolver-7** - Require a usable version for a named browser. A device model can mask the engine name, so retain the engine token fallback.
- **resolver-8** - Require the frozen `AppleWebKit/605.1.15` token for macOS Safari, even when Bowser identifies the browser. Match whole tokens in the fallback. Treat an explicit Qt token or a Linux, X11 or Windows platform as evidence of a non-Apple WebKit port. Use the WebKit floor for a known frozen build and fall back to the baseline otherwise.
- **user-agents-3** - Pin Bowser to an exact version. When changing detection or updating Bowser, check the [UA corpus](../../../tests/service/agents/user-agents.md) and run the service suite.

## Matching

- **target-2** - Compare semver components. Preserve version strings in the plan. Parse thresholds once per matcher and the lookup version once per search.
- **target-3** - Share the ordered lookup in [target.js](../internals/domain/target.js) between matching and traffic aggregation. Fold traffic ranges by their lower ends. Traffic affects only warm-up order.
- **matcher-1** - The nearest threshold at or below a visitor's version must cover every required module. Check intermediate versions against live compat data. Chromium-based Android WebViews can use Chrome Android thresholds when the plan lacks an Android row.
- **matcher-2** - When a named browser also identifies a Chromium engine, the selected candidate must cover both module sets. Exclude EdgeHTML from this pairing.
- When a recognized visitor would get the baseline, prefer a planned bucket with fewer modules if it covers the full scope after exclusions for both targets. Require native support for every feature in compat's external data. Prepare these thresholds at service creation. Break ties by bundle ID. Keep the baseline if coverage is uncertain.
- **matcher-3** - A macOS Safari string can come from an iPad or iPhone. Compare both the Safari version and a separate conservative iOS bound when selecting the bundle.
