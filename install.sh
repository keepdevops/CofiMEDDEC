#!/usr/bin/env bash
# CofiMEDDEC: download the latest (or tagged) release dist tarball from
# keepdevops/CofiMEDDEC, extract it, and install npm runtime dependencies.
#
# Usage:
#   ./install.sh
#   ./install.sh --tag v1.0.0 --dir ~/apps
#   curl -fsSL https://raw.githubusercontent.com/keepdevops/CofiMEDDEC/main/install.sh | bash
set -euo pipefail

REPO="keepdevops/CofiMEDDEC"
API_BASE="https://api.github.com/repos/${REPO}"
DOWNLOAD_BASE="https://github.com/${REPO}/releases/download"

INSTALL_DIR="$(pwd)"
TAG=""
DOWNLOAD_ONLY=0

usage() {
  sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
  cat <<'EOF'

Flags:
  --dir DIR          Parent directory for the extracted cofimeddec/ (default: cwd)
  --tag TAG          Release tag (default: latest non-draft release)
  --download-only    Extract the tarball, do not run npm install
  -h, --help         Show this help
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dir)
      shift
      INSTALL_DIR="${1:?--dir needs a directory}"
      ;;
    --tag)
      shift
      TAG="${1:?--tag needs a tag name}"
      ;;
    --download-only) DOWNLOAD_ONLY=1 ;;
    -h|--help) usage; exit 0 ;;
    *)
      echo "[cofimeddec-install] unknown flag: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
  shift
done

log() { echo "[cofimeddec-install] $*"; }
fail() { echo "[cofimeddec-install] ERROR: $*" >&2; exit 1; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "'$1' is required but was not found on PATH"
}

need_cmd curl
need_cmd tar
need_cmd uname
need_cmd mktemp

OS="$(uname -s)"
case "${OS}" in
  Darwin|Linux) ;;
  *)
    fail "unsupported OS '${OS}'. Need macOS or Linux (see INSTALL.md)."
    ;;
esac
log "os ${OS} arch $(uname -m)"

mkdir -p "${INSTALL_DIR}"
INSTALL_DIR="$(cd "${INSTALL_DIR}" && pwd)"

TMP="$(mktemp -d)"
cleanup() { rm -rf "${TMP}"; }
trap cleanup EXIT

AUTH_HEADER=()
if [ -n "${GITHUB_TOKEN:-}" ]; then
  AUTH_HEADER=(-H "Authorization: Bearer ${GITHUB_TOKEN}")
elif [ -n "${GH_TOKEN:-}" ]; then
  AUTH_HEADER=(-H "Authorization: Bearer ${GH_TOKEN}")
fi

fetch_release_json() {
  local url
  if [ -n "${TAG}" ]; then
    url="${API_BASE}/releases/tags/${TAG}"
  else
    url="${API_BASE}/releases/latest"
  fi
  curl -fsSL "${AUTH_HEADER[@]}" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "${url}"
}

# Prefer python3 for JSON; fall back to node (required later for the app anyway).
parse_asset() {
  local json="$1"
  if command -v python3 >/dev/null 2>&1; then
    printf '%s' "${json}" | python3 -c '
import json, sys
data = json.load(sys.stdin)
tag = data.get("tag_name") or ""
assets = data.get("assets") or []
cands = []
for a in assets:
    name = a.get("name") or ""
    if name.startswith("cofimeddec-dist-") and name.endswith(".tar.gz") and not name.endswith(".tar.gz.sha256"):
        cands.append((name, a.get("browser_download_url") or ""))
cands.sort(key=lambda x: x[0], reverse=True)
if not cands:
    names = ", ".join(sorted((a.get("name") or "") for a in assets)) or "(no assets)"
    print(f"NONE\t{tag}\t{names}")
    sys.exit(0)
name, url = cands[0]
print(f"OK\t{tag}\t{name}\t{url}")
'
  else
    need_cmd node
    # ShellCheck: node program text must stay single-quoted.
    # shellcheck disable=SC2016
    printf '%s' "${json}" | node --input-type=module -e '
const chunks = [];
for await (const c of process.stdin) chunks.push(c);
const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const tag = data.tag_name || "";
const assets = data.assets || [];
const cands = [];
for (const a of assets) {
  const name = a.name || "";
  if (name.startsWith("cofimeddec-dist-") && name.endsWith(".tar.gz") && !name.endsWith(".tar.gz.sha256")) {
    cands.push([name, a.browser_download_url || ""]);
  }
}
cands.sort((a, b) => b[0].localeCompare(a[0]));
if (!cands.length) {
  const names = assets.map((a) => a.name || "").filter(Boolean).sort().join(", ") || "(no assets)";
  console.log(`NONE\t${tag}\t${names}`);
  process.exit(0);
}
const [name, url] = cands[0];
console.log(`OK\t${tag}\t${name}\t${url}`);
'
  fi
}

log "querying GitHub Releases for ${REPO}${TAG:+ (tag ${TAG})}..."
RELEASE_JSON="$(fetch_release_json)" || fail "could not fetch release metadata from ${REPO}. Is a release published?"

ASSET_LINE="$(parse_asset "${RELEASE_JSON}")" || fail "failed to parse release JSON"

STATUS="$(printf '%s' "${ASSET_LINE}" | cut -f1)"
REL_TAG="$(printf '%s' "${ASSET_LINE}" | cut -f2)"
if [ "${STATUS}" != "OK" ]; then
  FOUND="$(printf '%s' "${ASSET_LINE}" | cut -f3-)"
  fail "no asset matching cofimeddec-dist-*.tar.gz on release '${REL_TAG:-unknown}'. Assets: ${FOUND}"
fi
ASSET_NAME="$(printf '%s' "${ASSET_LINE}" | cut -f3)"
ASSET_URL="$(printf '%s' "${ASSET_LINE}" | cut -f4)"
[ -n "${ASSET_URL}" ] || ASSET_URL="${DOWNLOAD_BASE}/${REL_TAG}/${ASSET_NAME}"

log "release ${REL_TAG} -> ${ASSET_NAME}"
ARCHIVE="${TMP}/${ASSET_NAME}"
curl -fL --retry 3 --retry-delay 2 "${AUTH_HEADER[@]}" -o "${ARCHIVE}" "${ASSET_URL}" \
  || fail "download failed: ${ASSET_URL}"

SUM_URL="${ASSET_URL}.sha256"
SUM_FILE="${ARCHIVE}.sha256"
if curl -fsSL "${AUTH_HEADER[@]}" -o "${SUM_FILE}" "${SUM_URL}" 2>/dev/null; then
  log "verifying SHA-256..."
  # sha256 files from this project are "<hash>  <filename>"
  if command -v shasum >/dev/null 2>&1; then
    ( cd "${TMP}" && shasum -a 256 -c "$(basename "${SUM_FILE}")" ) \
      || fail "SHA-256 mismatch for ${ASSET_NAME}"
  elif command -v sha256sum >/dev/null 2>&1; then
    ( cd "${TMP}" && sha256sum -c "$(basename "${SUM_FILE}")" ) \
      || fail "SHA-256 mismatch for ${ASSET_NAME}"
  else
    log "warning: no shasum/sha256sum; skipping checksum verify"
  fi
else
  log "no ${ASSET_NAME}.sha256 beside the asset; skipping checksum verify"
fi

log "extracting into ${INSTALL_DIR}..."
tar -xzf "${ARCHIVE}" -C "${INSTALL_DIR}"
APP_DIR="${INSTALL_DIR}/cofimeddec"
[ -d "${APP_DIR}" ] || fail "archive did not contain a cofimeddec/ directory"
[ -f "${APP_DIR}/package.json" ] || fail "package.json missing from the archive"
[ -x "${APP_DIR}/scripts/cari_start.sh" ] || [ -f "${APP_DIR}/scripts/cari_start.sh" ] \
  || fail "scripts/cari_start.sh missing from the archive"

if [ "${DOWNLOAD_ONLY}" -eq 1 ]; then
  log "download-only: extracted to ${APP_DIR}"
  trap - EXIT
  cleanup
  exit 0
fi

need_cmd node
need_cmd npm
node_major="$(node -p 'process.versions.node.split(".")[0]')"
if [ "${node_major}" -lt 24 ]; then
  fail "Node 24 or newer is required, found $(node --version)"
fi

log "running npm install --omit=dev in ${APP_DIR}..."
( cd "${APP_DIR}" && npm install --omit=dev ) || fail "npm install failed"

cat <<EOF

[cofimeddec-install] done.
  App dir: ${APP_DIR}
  Start:   cd ${APP_DIR} && scripts/cari_start.sh
  Local:   cd ${APP_DIR} && scripts/cari_start.sh local
  UI:      http://127.0.0.1:4317
  Guide:   https://github.com/keepdevops/CofiMEDDEC/blob/main/INSTALL.md
EOF
