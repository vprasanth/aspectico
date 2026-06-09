# Aspectico

Aspectico is a small browser app for refitting photos into a target aspect ratio without cropping. It scales the full image to fit, centers it on a new canvas, fills the remaining space with a selected background color, and exports the result.

Everything runs locally in the browser. Photos are not uploaded to a server.

## Features

- Drag-and-drop image upload
- Instagram-friendly presets: square, portrait, story/reel, landscape, wide, classic
- Source-resolution export mode for preserving as many pixels as possible
- Manual export width and height
- Background color picker and swatches
- Sampled background color suggestions from the loaded photo
- JPG, PNG, and WebP export
- JPG/WebP quality control
- Optional JPEG EXIF preservation
- Home-screen install support on mobile devices

## Run Locally

From this directory:

```bash
python3 -m http.server 5173
```

Then open:

```text
http://127.0.0.1:5173/
```

You can also open `index.html` directly in a browser, but a local server is closer to how it will run when distributed.

## Run With Docker Compose

Build and start the app:

```bash
docker compose up --build
```

Then open:

```text
http://127.0.0.1:5173/
```

Stop it with:

```bash
docker compose down
```

The exposed host port can be changed with:

```bash
ASPECTICO_PORT=8088 docker compose up --build
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for Portainer and versioning notes.

## Mobile Home Screen

Aspectico includes PWA metadata, an app icon, and a service worker for offline caching. On iPhone, open the site in Safari and use **Share → Add to Home Screen**.

For normal home-screen/offline behavior on mobile devices, serve the app over HTTPS. Localhost works for development, but a homelab deployment should sit behind a reverse proxy with a trusted certificate.

## Versioning

Use semantic versions for releases and the git commit hash for traceability. A good release tag format is:

```text
v0.1.0
```

The UI reads `version.json` and displays the version and commit in the controls panel. For local development, generate it with:

```bash
./scripts/write-version.sh
```

For Docker Compose builds, pass metadata as environment variables:

```bash
APP_VERSION=0.1.0 \
APP_COMMIT=$(git rev-parse --short=12 HEAD) \
BUILD_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ") \
docker compose up --build
```

In Portainer, set these as stack environment variables if you want the GUI to show release metadata:

```text
APP_VERSION=0.1.0
APP_COMMIT=<git commit hash>
BUILD_DATE=<UTC build timestamp>
```

## Run With Docker

Build the image:

```bash
docker build -t aspectico .
```

Run it:

```bash
docker run --rm -p 5173:80 aspectico
```

Then open:

```text
http://127.0.0.1:5173/
```

## Export Notes

The preview is scaled to fit the screen, but downloads are rendered at the selected export resolution. With **Use source resolution** enabled, Aspectico computes the target canvas from the uploaded image and selected ratio so the source image is not upscaled or cropped.

EXIF preservation is available for JPEG input and JPEG output only. EXIF can contain private metadata such as camera details, timestamps, and GPS location.
