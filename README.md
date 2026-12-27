# YouTubeMyTube

A browser extension to block YouTube videos, channels, users, Shorts, comments. Available for [Firefox](#Firefox) and [Chrome](#Chrome).

![screenshot](assets/screen-1.webp)

## Features

- Block channels by ID, handle or name.
- Block videos by ID or title.
- Block comments by author or content.
- Block content-areas: home feed, Shorts, Trending, Explore, Subscriptions, Mix content, comments, live chat, live streams, paid videos.
- Block/Unblock entries via YouTube `...` menus or browser toolbar popup.
- Instant filter for channel and video lists.
- Import/export settings; supports import of *BlockTube* backups.
- Automatic backup of last non-empty filters; only removed on *Reset* or uninstall.
- Light/Dark/System theming.

> [!NOTE]
> On collaboration videos, only the uploading channel is checked. A channel that appears as a collaborator does not block the video; block the video itself if needed.

## Install

### Firefox

[Install from Mozilla Addons](https://addons.mozilla.org/en-US/firefox/addon/youtubemytube/)

### Chrome

Chrome / Chromium require manual install as it is not published to the Chrome Web Store:

1. Download `youtubemytube-chrome.zip` from the [latest release](https://github.com/dcog989/YouTubeMyTube/releases).
2. Extract the zip archive to a permanent location.
3. Open `chrome://extensions` then turn on *Developer mode* (toggle in the top-right corner).
4. Click *Load unpacked* (top left) and select the unzipped folder.
5. Reload any open YouTube tabs.

## Privacy

YouTubeMyTube collects no personal data and sends nothing to the developer. Settings are stored locally and the only network requests go directly to YouTube to resolve public metadata. See [PRIVACY.md](PRIVACY.md).

---

## Technical

### Architecture

Manifest V3, DOM/CSS-first, with `declarativeNetRequest` for direct navigation. The extension relies on pre-compiled sets and CSS classes rather than YouTube's internal renderer schemas or page-level JavaScript injection, so it stays fast and resilient to YouTube UI changes.

- **Constant-time lookups.** IDs, handles and names are compiled into sets and checked in one step; performance doesn't degrade as the blocklist grows.
- **Batched DOM work.** Page changes are collapsed into a single pass, processed nodes are skipped, and hiding is a single CSS class rather than per-element style writes.
- **Capped matching.** Regex only runs on text fields capped at 4096 characters. That bounds the input, not the pattern: a pathological filter such as `/(a|aa)+$/` can still backtrack badly on a long comment.
- **Serialized writes.** A single service worker is the only writer, and redundant rule updates are diffed away.
- **No internals.** No JavaScript injection or network interception, so there's no per-response parsing and less to break.

### Development

```sh
just                # verify the repo: lint, format check and tests CI runs.
just dev            # rebuild JS and copy static assets on change
just run            # load the Firefox build in a temporary profile
just format         # Biome lint + format, writing fixes
just release        # bump version and push
just update         # latest allowed versions; bun outdated to preview
```

[Conventional Commit](https://www.conventionalcommits.org) with `cog bump --auto`; bumps version and creates the tag.

### Building from source

```sh
git clone https://github.com/dcog989/YouTubeMyTube
cd YouTubeMyTube
bun install --frozen-lockfile
just build      # store + source archives; build:firefox / build:chrome build one browser only
```

This writes the unpacked extension to `dist/firefox/` and `dist/chrome/`, the store archives to `dist/youtubemytube-firefox.zip` and `dist/youtubemytube-chrome.zip`, and the AMO source archive to `dist/youtubemytube-source.zip`.

Temporary load it in Firefox: `about:debugging#/runtime/this-firefox` → Load Temporary Add-on -> `dist/firefox/manifest.json`

---

## License

[GNU GPL v3](LICENSE).
