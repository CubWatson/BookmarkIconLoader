# Bookmark Icon Loader

A small extension for [Ladybird](https://ladybird.org) that fills in missing bookmark icons.

Ladybird saves a bookmark's icon when you visit the page, so imported bookmarks can show a gray globe until you open every one. This extension does that for you: it opens your bookmarks four at a time in muted background tabs, waits for each icon, and closes the tab.

## Install

1. Download the newest file from this repository's Releases page. Pick the `.xpi` if there is one. It is signed by Mozilla.
2. In Ladybird, open **File > Extensions** and click **Install from file...**.
3. Choose the file. The extension's page opens by itself.

If a release has only a `.zip`, it is unsigned. Ladybird refuses it unless **Allow unsigned extensions** is on in **Settings > Advanced**. That setting lowers your protection, so turn it off again when you are done. Turning it off disables unsigned extensions.

## Use

1. Untick any folders you want to skip.
2. Click **Load icons** and keep the tab open.
3. Pages that showed no icon are listed at the end.

It really visits each page, with whatever logins you have in Ladybird. Skip folders with banking pages or links that do something when opened, such as signing out.

## Privacy

It asks for two permissions: reading bookmarks, and seeing tabs so it can tell when an icon has loaded. Ladybird words the first as "Read and change your bookmarks", but the code only reads them. It collects nothing and sends nothing anywhere, other than opening your bookmarked pages.

## Develop

Needs Node 22 or newer.

```sh
npm ci
npm run check   # lint, test and build into dist/
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how the code works and how to make a change, with or without an AI agent, and [docs/SIGNING.md](docs/SIGNING.md) for Mozilla signing.

## Acknowledgments

Thanks to the [Ladybird](https://ladybird.org) team, whose open source code made it possible to work out how bookmark icons are saved, and to Mozilla for [web-ext](https://github.com/mozilla/web-ext) and add-on signing. This project isn't affiliated with either. Built with help from Claude.

## License

[MIT](LICENSE)
