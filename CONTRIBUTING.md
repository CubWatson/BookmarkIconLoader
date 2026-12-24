# Contributing to Bookmark Icon Loader

Thanks for your interest. This guide has everything you need to change the project, whether you write the code yourself or work with an AI agent.

Bookmark Icon Loader is a Manifest V2 extension for the Ladybird browser. It opens bookmarks in background tabs so that Ladybird saves their icons, then closes them. Plain JavaScript, no build step for the code, no runtime dependencies.

## Working with an AI agent

Agents are welcome here. Some agents do not read this file by themselves, so start with something like:

> Read CONTRIBUTING.md and docs/SIGNING.md before you change anything, and follow the rules in them.

- You are responsible for what you submit. Read the whole change and be able to explain it.
- Try the change in Ladybird yourself. The tests use a fake browser and cannot show how Ladybird behaves.
- Check what an agent says about Ladybird's extension API against Ladybird's source. It is young, and it differs from Firefox and Chrome.
- Say in the pull request that you used an agent, what you tested and what you did not.
- `AGENTS.md` and `CLAUDE.md` are ignored by Git on purpose. Keep your own copies on your computer if you like, but do not add them to a pull request. The checks reject them.

## Getting set up

Needs Node 22 or newer.

```sh
npm ci
npm run lint    # Mozilla's web-ext linter
npm test        # node:test, against a fake browser
npm run build   # dist/bookmark-icon-loader-<version>.zip
npm run check   # all three
```

Run `npm run check` before you commit. The linter gives one warning about Firefox for Android and `data_collection_permissions`. It is expected: the extension does not target Android.

## Where things stand

As of 2026-12-23:

- v1.2.0 is released, with a Mozilla-signed `.xpi` and an unsigned `.zip`. CI, releasing and signing have all run successfully.
- Version 1.1 was tested by hand in Ladybird on macOS: the page opened by itself after an update, and a run over one folder found and saved 5 of 5 icons. Version 1.2.0 changed only the manifest: `version`, `strict_min_version` and `data_collection_permissions`.

Not tested yet:

- installing the signed 1.2.0 file in Ladybird with **Allow unsigned extensions** off
- the toolbar button
- a run over a large collection
- Ladybird on Linux

If you test one of these, say so in an issue or a pull request, and update this section.

## Layout

| Path | What it is |
| --- | --- |
| `extension/` | Exactly what ships. Nothing else belongs here. |
| `extension/background.js` | Opens the page on a toolbar click, install or update. |
| `extension/loader.html`, `.css`, `.js` | The page, and all of the logic. |
| `test/loader.test.mjs` | Runs the real scripts in `node:vm` with a fake `browser`. |
| `.github/workflows/ci.yml` | Checks, then releases from `main`. |
| `docs/SIGNING.md` | How to get releases signed by Mozilla. |

## How it works

`loader.js` reads the bookmark tree and lists folders with web links. **Load icons** starts four workers that share a queue. Each one opens a tab, then polls `tabs.get()` until one of these happens:

- the tab has a `favIconUrl`: wait `SETTLE_MS` so the browser can save the icon, count it as found
- the page has been complete for `NO_ICON_MS` with no icon: list it as missed
- `TIMEOUT_MS` passes, or the tab is gone: list it as missed

The tab is closed in a `finally`, so none are left behind.

The timing constants must keep the form `NAME_MS = number`: the tests shorten them by matching that text.

## Ladybird facts worth knowing

Checked against the source of Ladybird 2026.51.0. Its extension API is young, so check again before relying on these.

- **Manifest V2 on purpose.** V3 extensions whose background is only a service worker did not work.
- **Extensions cannot see bookmark icons**, so the extension cannot tell which bookmarks lack one. It visits everything selected.
- The bookmarks API was read-only.
- `tabs.discard()` was not supported. `tabs.create`, `get`, `update` and `remove` were.
- Ladybird matches icons to bookmarks by address, including HTTP redirects. A page that changes its address in script can count as found while its bookmark keeps the globe.
- Toolbar icons must be PNG. SVG falls back to a generic icon.
- Later builds check Mozilla signatures and refuse unsigned files unless **Allow unsigned extensions** is on in **Settings > Advanced**.
- Ladybird did not update extensions by itself. Installing a newer file over the old one updates it in place.

## Testing by hand

1. In Ladybird, open **File > Extensions** and click **Install from file...**.
2. A signed `.xpi` should need nothing else. An unsigned build needs **Allow unsigned extensions**. It lowers your protection, so turn it off again afterwards. An agent must ask its user before turning it on.
3. Start with one small folder. A run visits real pages with whatever logins the browser has, so leave out folders with banking pages or links that do something when opened.
4. Check the icons in `about:bookmarks`, not only the count on the page.

When Ladybird is driven through macOS accessibility, a press on the toolbar button toggles it without a real click, so nothing opens. The page that opens after an install or update avoids that.

## Rules for the code

- Keep the permissions at `bookmarks` and `tabs`. A test guards this. If a change needs another one, open an issue first.
- Never add analytics, network calls or remote code. The manifest declares that no data is collected, and that must stay true.
- Never change the add-on ID in the manifest. Updates and Mozilla signing depend on it.
- Build page content with `textContent` and DOM methods, not `innerHTML`: bookmark titles are untrusted.
- Never commit or print Mozilla API keys. They live only in the GitHub Actions secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`.

## Submitting a change

1. For anything bigger than a small fix, open an issue first.
2. Fork the repository and make a branch.
3. Keep the change to one thing. Add or update a test when behavior changes.
4. Run `npm run check`.
5. Update this guide and the README if your change makes them wrong.
6. Open a pull request that says what changed, why, and how you tested it. Include your Ladybird version and operating system.

Leave `version` in `extension/manifest.json` alone: the maintainer raises it for a release. Contributions are released under the [MIT license](LICENSE).

## Releasing (maintainer)

Pushing a new version to `main` publishes it and submits it to Mozilla, so only the maintainer does it.

1. Raise `version` in `extension/manifest.json`. It is the only place that holds the version.
2. Merge to `main`.

When the checks pass, the workflow creates the tag `v<version>` and a release. If that version already has a release, it makes no new one, so ordinary commits to `main` do not release.

The secrets are set, so the release also gets a signed `.xpi`. A version number cannot be submitted to Mozilla twice, so a failed submission may need a higher version. See `docs/SIGNING.md`.
