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
