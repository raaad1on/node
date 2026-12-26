#!/usr/bin/env bash
set -euo pipefail

XRAY_BIN="${XRAY_BIN:-xray}"
PORT="${PORT:-18080}"
WORKDIR="${WORKDIR:-$(mktemp -d)}"
CONFIG="$WORKDIR/blackhole-204.json"

cleanup() {
  if [[ -n "${XRAY_PID:-}" ]]; then
    kill "$XRAY_PID" >/dev/null 2>&1 || true
    wait "$XRAY_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

cat > "$CONFIG" <<EOF
{
  "log": {"loglevel": "warning"},
  "inbounds": [{
    "tag": "socks-in",
    "listen": "127.0.0.1",
    "port": ${PORT},
    "protocol": "socks",
    "settings": {"udp": false, "auth": "noauth"}
  }],
  "outbounds": [{
    "tag": "204",
    "protocol": "blackhole",
    "settings": {
      "response": {
        "type": "http",
        "statusCode": 204
      }
    }
  }]
}
EOF

XRAY_JSON_STRICT=true "$XRAY_BIN" run -c "$CONFIG" >"$WORKDIR/xray.log" 2>&1 &
XRAY_PID=$!

for _ in $(seq 1 20); do
  if /usr/bin/curl -fsS --max-time 1 "socks5h://127.0.0.1:${PORT}" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

headers="$(/usr/bin/curl -sS -D - -o /dev/null --max-time 5 -x "socks5h://127.0.0.1:${PORT}" http://example.com/)"
printf '%s\n' "$headers"
printf '%s\n' "$headers" | grep -q "HTTP/1.1 204 No Content"
echo "blackhole statusCode 204: ok"
