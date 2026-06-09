FROM nginx:1.27-alpine

ARG APP_VERSION=local
ARG APP_COMMIT=dev
ARG BUILD_DATE=local

COPY index.html /usr/share/nginx/html/index.html
COPY styles.css /usr/share/nginx/html/styles.css
COPY app.js /usr/share/nginx/html/app.js
COPY version.json /usr/share/nginx/html/version.json
COPY manifest.webmanifest /usr/share/nginx/html/manifest.webmanifest
COPY service-worker.js /usr/share/nginx/html/service-worker.js
COPY icons /usr/share/nginx/html/icons

RUN printf '{\n  "version": "%s",\n  "commit": "%s",\n  "builtAt": "%s"\n}\n' "$APP_VERSION" "$APP_COMMIT" "$BUILD_DATE" > /usr/share/nginx/html/version.json

EXPOSE 80
