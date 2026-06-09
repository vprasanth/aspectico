#!/bin/sh
set -eu

version="${APP_VERSION:-0.1.0}"
commit="${APP_COMMIT:-$(git rev-parse --short=12 HEAD 2>/dev/null || printf dev)}"
built_at="${BUILD_DATE:-$(date -u +"%Y-%m-%dT%H:%M:%SZ")}"

cat > version.json <<EOF
{
  "version": "$version",
  "commit": "$commit",
  "builtAt": "$built_at"
}
EOF
