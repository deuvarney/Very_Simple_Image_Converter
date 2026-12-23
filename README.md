# Very Simple Image Converter

A small web app that converts images to WebP, PNG, JPEG, AVIF and ICO. Conversion happens in your browser, so your images are never uploaded to a server.

**Live demo:** https://deuvarney.github.io/Very_Simple_Image_Converter/

## Features

- Accepts WebP, PNG, JPEG, AVIF, HEIC, GIF, BMP and SVG input, one file or many at once (animated images keep only their first frame)
- Converts to WebP, PNG and JPEG by default, with AVIF and ICO (favicons) as options
- Quality and maximum size settings
- Light and dark themes, following your system unless you choose one
- Ten languages, including right-to-left Arabic
- Downloads one format, all formats of an image, or everything as a ZIP

## Offline and installing

After one visit the app works without a connection. The large AVIF, HEIC and (for Safari) WebP codecs are downloaded the first time they are needed and kept after that. If one is missing while you are offline, the app says so and finishes the image when you reconnect. Chrome and Edge offer to install it from the address bar; in Safari use **Add to Home Screen** or **Add to Dock**. Once installed in desktop Chrome or Edge, it also appears under "Open with" for images.

## Usage

1. Drop or paste images, or click the drop area to choose files.
   If you change a setting while a batch is converting, you can restart it, wait for it, or apply the change only to images still waiting.
2. Pick the output formats, quality and maximum size. Changes apply to images already added.
3. Download a single format from an image's card, **Download all** for that image, or **Download all images** for one ZIP.

## Development

Requires Node.js 20.9 or later and Yarn 1.

```bash
yarn install
yarn playwright install chromium webkit  # once, for the tests
yarn dev     # http://localhost:3000
yarn build   # static export to ./out
yarn test    # browser tests against ./out (run yarn build first)
```

Pushes to `main` are deployed to GitHub Pages by GitHub Actions.

## License

[MIT](LICENSE). The third-party codecs below keep their own licenses.

## Translations

Each language has its own pre-rendered page, such as [/fr/](https://deuvarney.github.io/Very_Simple_Image_Converter/fr/), with `hreflang` links between them. At the root address the app picks a language from your browser. Switching keeps any images you have added.

Each language is a file in [src/messages/](src/messages/), and English is the reference. To add one, copy `en.json`, then register it in [src/lib/languages.ts](src/lib/languages.ts), [src/i18n/messages.ts](src/i18n/messages.ts) and [src/i18n/index.ts](src/i18n/index.ts). The current translations have not been reviewed by native speakers, so corrections are welcome.

## Third-party codecs

- [libheif-js](https://github.com/catdad-experiments/libheif-js) (LGPL-3.0) reads HEIC files
- [jSquash](https://github.com/jamsinclair/jSquash) (Apache-2.0) writes AVIF, and WebP where the browser cannot
