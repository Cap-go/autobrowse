# Auto Browse (capgo-browser)

Mobile AI browser for iOS and Android (Capacitor 8). Sign in with ChatGPT, chat with an agent, and let it drive a native in-app browser on your behalf.

## Features (scaffold)

- **Connect ChatGPT** first screen with Continue with ChatGPT (OAuth 2 + PKCE, plan-usage scopes).
- **Secure tokens** in iOS Keychain / Android Keystore via `capacitor-secure-storage-plugin` (never `localStorage`).
- **Chat UI** (text first; voice planned with on-device STT/TTS).
- **Agent loop** against the OpenAI Responses API (`store: false`, `stream: true`) using only the ChatGPT plan token.
- **Browser tools** mapped to `@capgo/capacitor-inappbrowser` (navigate, screenshot, click, type, scroll, read DOM, extract).
- **Native Duo sidebar** via `@capgo/capacitor-native-navigation`: Back, Browse, Tabs and Settings in the side rail. Other devices keep the web browser controls.

## Docs

- [OAuth loopback spike](docs/oauth-spike.md) (mobile redirect risks and fallbacks)
- [Autofill notes](docs/autofill.md) (password managers in the webview)
- [Deep links](docs/deeplinks.md) (`autobrowse://run?prompt=…`, universal links on capgo.app)
- [Android release](store/android/README.md) (SDK/JDK, upload signing, Play assets and emulator verification)

## Requirements

- [Bun](https://bun.sh) for scripts and tests
- Xcode / Android Studio for native shells

## Setup

```bash
bun install
bun run build
bunx cap sync
```

Open native projects:

```bash
bunx cap open ios
bunx cap open android
```

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Vite dev server (web shell only) |
| `bun run build` | Production web bundle into `dist/` |
| `bun run typecheck` | TypeScript |
| `bun run lint` | ESLint |
| `bun test` | Unit tests (PKCE, OAuth parsing, agent helpers) |
| `bun run cap:sync` | Copy web assets and update native projects |

## Architecture

```
src/auth/*        Sign in with ChatGPT (PKCE, token refresh, secure storage)
src/agent/*       Responses API streaming + browser tool dispatch
src/browser/*     Thin wrapper over capacitor-inappbrowser
plugins/oauth-loopback   Loopback redirect listener for OAuth on mobile
```

## Agent constraints

This route does **not** support hosted MCP, native computer use, or image generation tools. The model may only call the browser function tools defined in `src/agent/tools.ts`.

## License

Private Capgo repository. See LICENSE if present.

## App Store

Everything needed for App Store Connect lives in `store/`:

- `store/creative/apple/`: Header and Search Results artwork, generation tool instructions and verified App Store Connect draft assignments.

- `store/metadata.md`: name, subtitle, description, keywords, age rating, privacy label, review notes
- `website/`: https://autobrowse.dev (landing, privacy, terms, support, deep links, app-link files). `bun run site:deploy`
- `store/icon/`: 1024 icon source (`icon.svg`) and PNG
- `store/screenshots/`: 6.9" and 6.5" iPhone screenshots

Regenerate screenshots (needs `bun run dev` on port 5179):

```bash
bunx vite --port 5179 &
cd store/tools && bun install && bun shoot-raw.mjs && bun frame.mjs
```

Regenerate native icons and splash from `assets/`:

```bash
bunx @capacitor/assets generate --ios --android --iconBackgroundColor '#14c7c0' --splashBackgroundColor '#0b0d12'
```

## Live updates (Capgo)

Compatible web changes normally ship through [Capgo](https://capgo.app) live updates.
For new features, including web-only features, bump the package version above the last native
release and include `[skip ci]` in the merge commit title. Run **Capgo Release** manually
from `main` immediately after merging, with `release_target=native`, `native_platform=both` and `build_mode=release`.
Check the review notes before merging. Hold further merges and OTA runs until the native release succeeds. Delta updates send only changed files.

The app discloses this to users (Settings, "Live updates" note in the About footer) and to App Review
(the "Live updates disclosure (Capgo)" block in `store/metadata.md`), as required by App Review
Guideline 2.5.19. Keep live updates to bug fixes and small improvements of the reviewed app: they must
not change its primary purpose (DPLA 3.3.1(B), Guideline 2.5.2). The **Capgo Release** workflow routes
any native code, native config or permission change to a native store build, which is what the
disclosure states. If a change makes the disclosure inaccurate, update the in-app text
(`LIVE_UPDATES_NOTE` in `src/ui/app.ts`) and the review notes in the same PR.

Releases are shipped by the **Capgo Release** workflow (`.github/workflows/capgo.yml`) on every push to
`main` that touches the app (see "Capgo CI" below); to start one, run it manually with
`release_target=auto` (see below before forcing `ota`).
The old `release:live` script was removed. Manual uploads to the CI-managed channel (`bundle upload` to `production` from a laptop or any other script) are not supported: they bypass the workflow's release tag, live update floor, source-order and native metadata guards. To ship a live update outside the automatic trigger, run **Capgo Release** manually (`workflow_dispatch`) with `release_target=auto`, which keeps the native-change detection; force `release_target=ota` only after checking that nothing native changed since the release tag (native paths and the Capacitor runtime resolved in `bun.lock`), because a forced target skips that detection. Set `allow_rollback=true` only after checking that the run's commit should replace the channel's current web content (an intentional rollback).

Devices download in the background and switch on next launch. A bundle that does not
call `CapacitorUpdater.notifyAppReady()` within 10 s rolls back automatically.
Native changes (new plugins, `Info.plist`, entitlements) still need a store build.
Dashboard: https://console.capgo.app/app/app.capgo.browser

## Capgo CI

The **Capgo Release** workflow verifies the project (lint, typecheck, tests, build), then decides between a
live update and a native build: a manual `release_target` wins; otherwise any change since the release tag
under `ios/`, `android/`, `capacitor.config.*`, the native parts of `plugins/*`, or in the resolved
`@capacitor/core|ios|android` versions in `bun.lock` goes native; otherwise `bundle releaseType` decides. Live
updates upload the web bundle (`<version>+build.<run>.<attempt>.<sha7>`, `--fail-on-incompatible`,
`--min-update-version` = native version on the release tag). Native releases request Capgo Builds for both
platforms, then upload the same web build as the channel's native baseline
(`<version>+native.<run>.<attempt>.<sha7>`) and move the release tag. Every `build request` passes
`--output-upload --output-retention 7d`, so each build can be downloaded or installed in the Capgo cloud
simulator for 7 days. Runs are queued in one group for the app across all channels (`capgo-release`, `queue: max`), never cancelled.

**Secrets and credentials.** The only GitHub secret is the `CAPGO_TOKEN` org secret (it needs app admin
rights). Signing and store credentials are stored on Capgo for `app.capgo.browser` (`bunx @capgo/cli@latest
build credentials push app.capgo.browser`; check with `build credentials remote-status app.capgo.browser`):
the iOS certificate, provisioning profile and App Store Connect API key, and the Android keystore and Play
service account. `build request` uses them automatically because the workflow passes no signing credential
(do not add `--use-stored-credentials`, and do not put any signing secret in the build env: one such value
makes the CLI ignore the stored credentials).

- Release builds (`build_mode=release`, the default) require the stored store keys of **both** platforms:
  `PLAY_CONFIG_JSON` (Google Play upload, production track, status completed) and `APPLE_KEY_ID`,
  `APPLE_ISSUER_ID`, `APPLE_KEY_CONTENT` (App Store Connect upload, App Store review submission with automatic
  release after approval, release notes "Bug fixes and improvements."). The detection job checks them before
  either platform builds and fails if any is missing, because the baseline that follows raises the live
  update floor and the new binary must reach both stores.
  The native baseline is uploaded and linked to the channel first, carrying the new version as its own `min_update_version`; the release tag moves after it. Live updates take their floor from the release tag's native version, so the live update floor advances only when the tag move succeeds; store submission alone moves neither. The workflow does not wait for App Store approval, so once the release finishes older iOS binaries get no new live updates until users install the approved version (a gap accepted for the review window). If both stores accepted the binaries but `upload-native-baseline` failed: when it failed before the baseline was linked, the channel keeps its previous bundle and floor, and later live updates use the old floor (subject to the usual checks, such as native package metadata on that bundle); when the baseline was linked but the tag move failed, the channel already holds the new baseline (with its new `min_update_version`) while the release tag, and so the live update floor, still records the old release, and live updates are refused ("a native release did not finish moving the tag") until the two agree. To recover, re-run the failed `upload-native-baseline` job only if the failure was transient, no newer run has published to the channel since, and the release commit is still on the default branch (the job re-runs every release guard and stops if one no longer passes). Otherwise a re-run cannot finish that release: if a newer run published to the channel, release in a new native run from a commit that contains that bundle's source; if the release commit is no longer on the default branch (it was rewritten), release in a new native run from the current default branch. That run still has to descend from the release tag (`capgo-native-<channel>`): if the rewrite removed only the failed release commit, the tag's commit is still on the default branch and the new run works. If the rewrite also removed the tag's commit, correct the tag first, by hand, while no release run is running or queued (check the Actions tab), so no run reads or moves it at the same time: pick a commit of the rewritten default branch whose native sources and resolved Capacitor runtime (the `@capacitor/core`, `@capacitor/ios` and `@capacitor/android` versions in `bun.lock`) both match the binaries in the stores; read the current tag object with `git ls-remote origin refs/tags/capgo-native-<channel>` (call it `<old>`); create the annotated tag with `git tag -f -a capgo-native-<channel> -m 'native-version=<version in the stores>' <commit>`; and push it with an explicit lease, `git push --force-with-lease=refs/tags/capgo-native-<channel>:<old> origin refs/tags/capgo-native-<channel>` (a bare `--force-with-lease` is rejected for tags, which have no remote-tracking ref). If no commit on the rewritten branch matches both, delete the tag the same way (`git push --force-with-lease=refs/tags/capgo-native-<channel>:<old> origin :refs/tags/capgo-native-<channel>`) and run the bootstrap native release from the default branch instead (`release_target=native`, `build_mode=release`, `native_platform=both`) with a `package.json` version above the one in the stores. Once the tag is corrected, start the new native run. In both cases use a `package.json` version above the one that reached the stores, and dispatch with `allow_rollback=true` only after checking, when the commit of the channel's linked baseline is not an ancestor of the new release commit.
- A release-mode native build always builds both platforms: `native_platform=android` or `ios` with
  `build_mode=release` fails at detection. A release-mode native build must also run on a commit already on
  `main` (the tag moves onto it).
- `build_mode=debug` (manual dispatch) is a test build: Android uses `--no-playstore-upload` and iOS gets no
  App Store Connect key from the workflow (its build number is still bumped from App Store Connect);
  neither is submitted for review, and a debug build never reserves a version, publishes a baseline or moves
  the release tag. It is a Capgo download link (7 days). Debug may use `native_platform=android` or `ios`.
  Note: the App Store Connect key stored on Capgo cannot be excluded for a single build, so Capgo may still
  upload an iOS debug build to App Store Connect/TestFlight (it is never submitted or released).

**Native version reservation.** Before either platform of a release build starts, the
`reserve-native-version` job pushes the tag `capgo-native-version-<version>` (for example
`capgo-native-version-1.0.21`) onto the release commit. The workflow never moves or deletes it, so it survives a
release that fails after one store already accepted its binary. A retry or new run from the same commit
reuses it; a run from any other commit with that `package.json` version fails before building and asks for a
version bump. Delete a reservation tag by hand (`git push origin :refs/tags/capgo-native-version-<version>`)
only if you are sure no store received that version and no run for it is queued or running.

**Bootstrap (once, before the first release).** Every run (a push to `main` that matches the path filters, or a manual run) reads the release marker tag
`capgo-native-production` (`capgo-native-<channel>` for other channels). Until it exists every automatic run
fails, so no live update can reach the installed binaries before a native baseline is recorded. A manual
`release_target=native` + `build_mode=debug` test build works before the tag exists (Capgo download only, no
baseline, no tag). Create the tag in one of two ways:

1. **You know the exact commit the store binaries were built from.** Tag it with their native version, then
   re-run the workflow:

   ```sh
   git tag -a capgo-native-production -m 'native-version=<version of the shipped binaries>' <sha-of-that-exact-commit>
   git push origin refs/tags/capgo-native-production
   ```

   The next native release then needs a `package.json` version above that native version.
2. **The shipped commit is not known exactly.** Do not guess or tag an older commit. Set `version` in
   `package.json` above the version in both stores, merge it into `main` (its push fails at detection, as
   expected), then run **Capgo Release** manually **from `main`** with `release_target=native`,
   `build_mode=release` and `native_platform=both`. That run builds and submits both platforms, uploads the
   native baseline and creates the tag on its commit with `native-version=<package.json version>`. A bootstrap
   dispatched from any other branch is refused.

Correct either tag by hand only while no Capgo Release run is queued or running.

**Channel prerequisite.** The channel must exist; every publishing job reads its current bundle and fails if it
cannot. A channel with no bundle linked yet ("does not have a bundle linked") can only be seeded by a native
release; a live update refuses to publish to it.

**Native package metadata.** A live update is only published when the channel's linked bundle records its native packages (read from the Capgo API before the upload). A legacy bundle uploaded without that metadata would make `--fail-on-incompatible` skip its comparison, so the live update is refused until a native release (`release_target=native`, `build_mode=release`, `native_platform=both`) links a baseline that records them.

**Source order and debug runs.** Live update bundles are named `<version>+build.<run>.<attempt>.<sha7>` and native baselines `<version>+native.<run>.<attempt>.<sha7>`. Before any upload or store build, the workflow requires the commit recorded in the channel's current bundle name to be contained in the run's commit, so an older ref can never replace newer web content. A manual dispatch with `allow_rollback=true` skips only that check, for an intentional rollback. A live update refuses a channel bundle whose name records no commit (older `+build.N.A` / `-build.N` names, bundles uploaded by hand, or anything else unparseable): run a native release first (its baseline records its commit), or verify that the run's commit contains the channel's web content and dispatch with `allow_rollback=true`. A native release (including the bootstrap) still proceeds over such a bundle with a warning, since it is gated by the native version and the release tag's ancestry and its baseline replaces the bundle with one that records a commit. After that first native release the channel always holds a `+native.*.<sha7>` or `+build.*.<sha7>` bundle. An empty channel is handled separately (only a native release can seed it). `build_mode=debug` never publishes a live update: with `release_target=auto` it runs a native test build, and `release_target=ota` is refused. Each release-mode build job also re-checks that the `capgo-native-version-<version>` reservation still points at the run's commit before it requests a store build. Release-mode build jobs, the baseline job and the tag move also re-check that the run's commit is still on the live default branch, and a release-mode native build must be above every `capgo-native-version-*` reservation that belongs to another commit (a higher version may already be in a store), checked at detection and again before each build. Right before each live update or baseline upload, the job re-reads the channel's current bundle and stops if it changed since its source-order and metadata checks. Debug native builds do not need to descend from the release tag, so they can be built from other branches, but when the channel has a release tag their `package.json` version must be at least the tag's native version (equal is allowed for a debug build; a release build needs a higher one). Release runs of every channel share one queue (`capgo-release`), so a lower native version on one channel can never be submitted while a higher one reserved on another channel is in flight. Each guard reads the current default branch from origin (`git ls-remote --symref origin HEAD`) rather than from the triggering event, and fails closed if it cannot.
