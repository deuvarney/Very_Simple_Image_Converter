# Very Simple Image Converter

A small web app that converts images to WebP, PNG and JPEG. Conversion happens in your browser, so your images are never uploaded to a server.

**Live demo:** https://deuvarney.github.io/Very_Simple_Image_Converter/

## Features

- Accepts WebP, PNG and JPEG input, one file or many at once
- Converts each image to all three formats automatically
- Downloads all formats of an image as a ZIP file

## Usage

1. Drop images onto the drop area, or click it to choose files.
2. Pick the output formats, quality and maximum size. Changes apply to images already added.
3. Download a single format from an image's card, **Download all** for that image, or **Download all images** for one ZIP.

## Development

Requires Node.js 20.9 or later and Yarn 1.

```bash
yarn install
yarn playwright install chromium  # once, for the tests
yarn dev     # http://localhost:3000
yarn build   # static export to ./out
yarn test    # browser tests against ./out (run yarn build first)
```

Pushes to `main` are deployed to GitHub Pages by GitHub Actions.
