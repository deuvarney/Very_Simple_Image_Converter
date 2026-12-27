# Very Simple Image Converter

Convert images to WebP, PNG, JPEG, AVIF and ICO in your browser. Nothing is uploaded: there is no server.

**[Open the app](https://deuvarney.github.io/Very_Simple_Image_Converter/)** · **[Browse the components](https://deuvarney.github.io/Very_Simple_Image_Converter/storybook/)**

It is a small app built the way a larger one would be: tested, accessible, translated, installable and able to work offline.

![The app in the light theme with two converted images](docs/screenshot-light.png)

<details>
<summary>Dark theme, in Arabic (right-to-left)</summary>

![The app in the dark theme, in Arabic](docs/screenshot-dark-arabic.png)

</details>

## Features

- **Input:** WebP, PNG, JPEG, AVIF, HEIC, GIF, BMP and SVG (animated GIF, PNG and WebP stay animated when converted to WebP, in browsers with ImageDecoder)
- **Output:** WebP, PNG and JPEG by default, AVIF and ICO (favicons) as options
- Quality and maximum size settings
- Advanced options: rotate, flip, a target file size, lossless WebP, JPEG background colour and a file name pattern
- Compare each result with the original using a slider
- Shows how much smaller or larger each result is, and remembers your settings
- Batches with progress and cancel; changing a setting mid-batch asks what to do
- Download one format, every format of an image, or everything as a ZIP
- Drop, choose or paste images
- Light and dark themes
- Ten languages, including right-to-left Arabic
- Installable, and works offline

Converted files do not keep metadata such as location or camera details.

## How it works

```mermaid
flowchart LR
  subgraph page [Page]
    UI[React components] -->|files and settings| Store[ConversionStore<br/>queue]
    Store -->|state| UI
  end
  subgraph worker [Web Worker]
    Decode[Decode] --> Resize[Resize] --> Encode[Encode]
  end
  Store -->|one image at a time| Decode
  Encode -->|Blobs| Store
  Codecs[[WebAssembly codecs<br/>loaded on demand]] -.-> Decode
  Codecs -.-> Encode
  SW[(Service worker cache)] -.->|app and codecs| page
  SW -.-> worker
```

| Choice                                     | Why                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| Static export on GitHub Pages              | No server to run or to trust with anyone's images                        |
| Conversion in a Web Worker                 | Large images do not freeze the page                                      |
| Queue in a plain class, outside React      | Cancelling and restarting batches is testable without a browser          |
| Browser encoders first, WebAssembly second | Smaller downloads; WebAssembly fills the gaps (AVIF, and WebP in Safari) |
| Hand-written service worker                | Full control over which files are saved first and which on demand        |
| A pre-rendered page per language           | Search engines and link previews see translated text                     |

Where to look: [the queue](src/lib/conversionStore.ts), [the worker](src/lib/convert.worker.ts), [the service worker](scripts/sw-template.js).

## Components

The interface is built with [Ant Design](https://ant.design/). Storybook shows each part in the states that are awkward to reach in the app, such as a missing codec or the crash screen, with theme and language switches in the toolbar. Every story is also a test, including an accessibility scan.

## Security

A Content Security Policy blocks the page from sending anything to another site, so the privacy promise is enforced by the browser rather than only stated. GitHub Pages cannot send headers, so the policy is a tag in each page and does not govern the conversion worker, which only loads this app's own code. CodeQL, dependency review and secret scanning watch the repository. See [SECURITY.md](SECURITY.md) to report a problem.

## Offline and installing

After one visit the app works without a connection. Chrome and Edge offer to install it from the address bar; in Safari use **Add to Home Screen** or **Add to Dock**. Once installed in desktop Chrome or Edge, it also appears under "Open with" for images.

The large AVIF, HEIC and (for Safari) WebP codecs are downloaded the first time they are needed, then kept. If one is missing while you are offline, the app says so and finishes the image when you reconnect.

## Development

Requires Node.js 20.9 or later and Yarn 1. CI uses Node 24.

```bash
yarn install
yarn playwright install chromium webkit  # once, for the browser tests
yarn dev        # http://localhost:3000
yarn lint
yarn typecheck
yarn format:check
yarn test:unit  # queue and helpers, with Vitest
yarn storybook  # the components on their own, at http://localhost:6006
yarn test:stories  # renders, scans and clicks through every story
yarn build      # static export, service worker and Storybook, in ./out
yarn test       # browser and accessibility tests against ./out
```

Pull requests run all of the above plus Lighthouse. Adding the `skip-e2e` label to a pull request skips the browser tests and Lighthouse, and marks it `e2e-not-run` until they pass. Pushes to `main` run the same checks and then deploy to GitHub Pages.

## Translations

Each language has its own page, such as [/fr/](https://deuvarney.github.io/Very_Simple_Image_Converter/fr/). At the root address the app picks a language from your browser. Switching keeps any images you have added.

Messages are in [src/messages/](src/messages/), with English as the reference. To add a language, copy `en.json`, then register it in [languages.ts](src/lib/languages.ts), [load.ts](src/i18n/load.ts) and [all.ts](src/i18n/all.ts). The current translations have not been reviewed by native speakers, so corrections are welcome.

## License

[MIT](LICENSE). The third-party codecs keep their own licenses:

- [libheif-js](https://github.com/catdad-experiments/libheif-js) (LGPL-3.0) reads HEIC files
- [jSquash](https://github.com/jamsinclair/jSquash) (Apache-2.0) writes AVIF, and WebP where the browser cannot
