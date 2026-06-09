# Deployment

This app is a static web app served by Nginx in Docker. The container listens on port `80`; the host port is configurable through Compose.

## Portainer Stack Variables

Set these environment variables in the Portainer stack if you want predictable deployment metadata and port mapping:

```text
ASPECTICO_PORT=5173
APP_VERSION=0.1.0
APP_COMMIT=<git commit hash>
BUILD_DATE=<UTC build timestamp>
```

## Mobile Home-Screen Deployment

Aspectico includes:

- `manifest.webmanifest`
- `service-worker.js`
- `icons/icon.svg`
- iOS home-screen metadata in `index.html`

On iPhone, install it from Safari with **Share → Add to Home Screen**.

For reliable iOS home-screen and offline behavior, serve the app over HTTPS. In a homelab, use a reverse proxy such as Caddy, Traefik, or Nginx Proxy Manager in front of the container and provide a trusted certificate.

If you deploy by IP address or plain HTTP, the app can still load in the browser, but home-screen/offline behavior may be limited.

`ASPECTICO_PORT` controls the host port exposed by Docker Compose. For example:

```text
ASPECTICO_PORT=8088
```

Then open:

```text
http://<your-host>:8088/
```

## Versioning

Use semantic versions for releases:

```text
v0.1.0
```

The app displays:

```text
Version <APP_VERSION> · <APP_COMMIT>
```

This data is written to `version.json` at Docker build time. The relevant Compose build args are:

```yaml
args:
  APP_VERSION: ${APP_VERSION:-local}
  APP_COMMIT: ${APP_COMMIT:-dev}
  BUILD_DATE: ${BUILD_DATE:-local}
```

## Local Docker Compose

Run with metadata:

```bash
ASPECTICO_PORT=5173 \
APP_VERSION=0.1.0 \
APP_COMMIT=$(git rev-parse --short=12 HEAD) \
BUILD_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ") \
docker compose up --build
```

Then open:

```text
http://127.0.0.1:5173/
```

## Portainer Git Deployment

Recommended free homelab path:

1. Push this repo to GitHub, GitLab, or Gitea.
2. In Portainer, go to **Stacks**.
3. Choose **Add stack**.
4. Select **Git repository**.
5. Set the repository URL.
6. Set the compose file path to `compose.yml`.
7. Add stack environment variables.
8. Deploy.

Portainer can build the image locally from the repository because `compose.yml` uses `build:`.

## Registry-Based Deployment

If you later push a prebuilt image to GHCR or Docker Hub, change `compose.yml` from:

```yaml
build:
  context: .
```

to:

```yaml
image: ghcr.io/<user>/aspectico:0.1.0
```

This makes Portainer pull the image instead of building it locally. It is cleaner for multiple hosts, but the Git build path is simpler for a homelab.
