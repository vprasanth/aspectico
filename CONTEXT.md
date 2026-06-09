# Aspectico Context

## Purpose

Aspectico is a static browser app for refitting photos into a target aspect ratio without cropping. It scales the full image to fit inside a new canvas, centers it, fills the remaining space with a chosen background color, and exports the result.

All processing happens locally in the browser.

## Current Features

- Drag-and-drop or click-to-load image upload
- Aspect ratio presets:
  - Square `1:1`
  - Portrait `4:5`
  - Story/Reel `9:16`
  - Landscape `1.91:1`
  - Wide `16:9`
  - Classic `4:3`
- Source-resolution export mode
- Manual export width/height when source-resolution mode is disabled
- Background color picker
- Fixed swatches plus sampled colors from the loaded photo
- JPG, PNG, and WebP export
- JPG/WebP quality slider
- Optional JPEG EXIF preservation
- High-DPI preview canvas
- Mobile-aware preview sizing
- Build/version display in the UI
- PWA metadata for mobile home-screen install
- Service worker offline cache for static app assets

## Important Implementation Details

- Main files:
  - `index.html`
  - `styles.css`
  - `app.js`
- No frontend framework or build step is used.
- Preview and export both use the Canvas API.
- Export uses a full-resolution canvas; the visible preview is a separate scaled canvas.
- The preview canvas uses `devicePixelRatio`, capped at `3x`, for sharper display.
- Mobile preview sizing is calculated from the actual drop-zone dimensions, not window guesses.
- The source-resolution mode computes the largest no-upscale canvas matching the selected ratio.
- JPEG EXIF preservation copies the source EXIF APP1 segment into the exported JPEG and normalizes orientation to `1`.
- Photo color swatches are sampled from the rendered preview canvas, excluding pixels matching the current background color.
- `manifest.webmanifest`, `icons/icon.svg`, and `service-worker.js` support mobile home-screen installation.
- iOS users install from Safari with Share -> Add to Home Screen.
- HTTPS is recommended/required for normal mobile PWA behavior outside localhost.

## Deployment

- Docker image uses `nginx:1.27-alpine`.
- Compose file is `compose.yml`.
- Container listens on port `80`.
- Host port is controlled by:

```text
ASPECTICO_PORT=5173
```

- Compose port mapping:

```yaml
ports:
  - "${ASPECTICO_PORT:-5173}:80"
```

## Version Metadata

The app loads `version.json` and displays:

```text
Version <version> · <commit>
```

Docker build args:

```text
APP_VERSION
APP_COMMIT
BUILD_DATE
```

Local helper:

```bash
./scripts/write-version.sh
```

Recommended release tags:

```text
v0.1.0
```

## Useful Commands

Run locally:

```bash
python3 -m http.server 5173
```

Run with Docker Compose:

```bash
docker compose up --build
```

Run with custom port and metadata:

```bash
ASPECTICO_PORT=8088 \
APP_VERSION=0.1.0 \
APP_COMMIT=$(git rev-parse --short=12 HEAD) \
BUILD_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ") \
docker compose up --build
```

Validate JS:

```bash
node --check app.js
```

Validate Compose:

```bash
docker compose config
```

## Existing Docs

- `README.md`: user-facing usage docs
- `DEPLOYMENT.md`: Portainer, versioning, and deployment notes
- `CONTEXT.md`: compact project context for future assistant sessions
