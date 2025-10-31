# Font Viewer

A TypeScript-only, frontend-only font tester. Select a common font, set the weight, upload your own font file (ttf/otf/woff/woff2) and preview text. Copy the text or print the preview.

## Why this application?

I am using linux and don't have a quick way to print something using these fonts, so  I just created this application to copy text using these fonts :D.

## Run locally

```bash
# from /home/angeloh/Desktop/work/font-viewer
npm install
npm run dev
```

Open the URL shown (usually `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## Notes
- Uploaded fonts are kept in memory for the current session only and are not uploaded to any server.
- The preview uses the CSS Font Loading API to register uploaded fonts dynamically.
- "Common fonts" rely on fonts available on your OS. If a font is not installed, the listed fallbacks are used.
