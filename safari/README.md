# Safari wrapper

> **Status (2026-11-09): distributed as a direct download, not through the Mac
> App Store.** Build 6 was rejected a third time under 3.1.1: on the US
> storefront a link out is allowed, but plans bought on the web must ALSO be
> purchasable through In-App Purchase (3.1.3(b)). Rather than add IAP now, we
> ship a Developer ID signed, notarized DMG. Revisit IAP together with the
> mobile app, so payments are solved once for both. The App Store notes below
> are kept for that day.

## Direct download (current)

One-time setup:

1. developer.apple.com > Certificates > **Developer ID Application** for team
   `K49DULAR4B` (only the Account Holder can create it). Install it in the
   login keychain.
2. Make an app-specific password at account.apple.com, then:
   `xcrun notarytool store-credentials bulkpublish-notary --apple-id <id> --team-id K49DULAR4B --password <app-specific password>`

Each release:

```bash
safari/build-direct.sh    # -> safari/dist/BulkPublish-Extension-<version>.dmg (+ .sha256)
```

It builds the WXT Safari output, archives, exports with `developer-id`,
packs and signs a DMG, notarizes, staples, and checks it with `spctl`.
Publish the DMG as a GitHub Release asset on this repo and link the website
to the release's download. Users drag the app to Applications, open it once,
then tick the extension in Safari > Settings > Extensions. Updates are not
automatic: bump the version and ship a new DMG.

## Mac App Store (paused)

The Xcode project here wraps the WXT Safari build. It references
`../.output/safari-mv3` rather than copying it, so always rebuild first:

```bash
npx wxt build -b safari --mv3     # MV3 — WXT defaults Safari to MV2
open "safari/BulkPublish for Safari/BulkPublish for Safari.xcodeproj"
```

Then Product › Archive, and Distribute App › App Store Connect.

Fixed identity — never change these, or the store treats it as a new app:

| | |
|---|---|
| App bundle id | `com.bulkpublish.safari` |
| Extension bundle id | `com.bulkpublish.safari.Extension` |
| Team | `K49DULAR4B` |
| Minimum macOS | 13.0 |

Bump `CURRENT_PROJECT_VERSION` on every upload (and `MARKETING_VERSION` with
`package.json` on a release).

## App Review rules this build depends on

- **3.1.1** — build 5 was rejected again for selling plans outside the app;
  arguing 3.1.3(f) does not work. The app is sold on the **United States
  storefront only**, where a link out to the website's checkout is allowed:
  the host app's "See plans and pricing" link opens the pricing page in the
  default browser, and Settings in the popup links there too. Do not add
  other storefronts in App Store Connect unless in-app purchase is added. The
  popup still hides prices and credit balances and `lib/store-copy.js` still
  strips purchase sentences from server messages; that is belt and braces,
  not a requirement.
- **2.1** — the host app's button must never be a dead end. When Safari has not
  registered the extension yet, `showPreferencesForExtension` errors
  (`SFErrorDomain` 1) or never calls back; `ViewController` then opens Safari
  itself after 3 s and shows manual steps. Build 4 was rejected for this.
- **5.2.5** — no "Safari" in the App Store **name**, subtitle or keywords,
  and no Safari imagery in screenshots. Build 5 was rejected for the name
  "BulkPublish for Safari". The app's product name and the Safari manifest
  name are both "BulkPublish Extension" and must match (the packager refuses a
  mismatch). The Xcode targets and folder keep their old names; only
  `PRODUCT_NAME` and the display names changed, so the bundle ids are intact.
- Review notes must include a demo account on a paid plan plus an API key: the
  Free plan's 10 API requests a day run out within minutes of status polling.
