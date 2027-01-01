#!/usr/bin/env bash
# CofiMEDDEC one-command installer.
# Installs Node 24+, llama-server, an optional default GGUF, the app release,
# a cofimeddec launcher, then starts the app and prints the URL.
#
# Usage:
#   curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash
#   curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash -s -- --yes --no-models
#   ./install.sh --dir ~/.cofimeddec --tag v1.0.0
set -euo pipefail

INSTALLER_VERSION="1.1.0"
REPO="keepdevops/CofiMEDDEC"
API_BASE="https://api.github.com/repos/${REPO}"
LLAMA_REPO="ggml-org/llama.cpp"
LLAMA_API="https://api.github.com/repos/${LLAMA_REPO}"
NODE_VERSION="24.12.0"
# README default model (~10.6 GB). Override with COFIMEDDEC_MODEL_URL / COFIMEDDEC_MODEL_NAME.
DEFAULT_MODEL_NAME="phi-4-Q5_K_M.gguf"
DEFAULT_MODEL_URL="https://huggingface.co/bartowski/phi-4-GGUF/resolve/main/phi-4-Q5_K_M.gguf"
DEFAULT_MODEL_BYTES=10604188096
DEFAULT_PORT="4317"

PREFIX="${COFIMEDDEC_HOME:-$HOME/.cofimeddec}"
TAG=""
ASSUME_YES=0
NO_MODELS=0
DO_UNINSTALL=0
PURGE=0
SKIP_START=0

usage() {
  cat <<EOF
CofiMEDDEC installer v${INSTALLER_VERSION}

One-command install for macOS (arm64/x86_64) and Linux (x86_64/arm64).

Usage:
  curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash
  curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash -s -- [flags]
  ./install.sh [flags]

Flags:
  --dir DIR       Install root (default: \$COFIMEDDEC_HOME or ~/.cofimeddec)
  --tag TAG       App release tag (default: latest)
  --yes, -y       Do not prompt before sudo / large downloads
  --no-models     Skip the default GGUF download
  --skip-start    Install only; do not start the app
  --uninstall     Remove the app install (keeps user data and models)
  --purge         With --uninstall, also delete models and user data
  --version       Print installer version
  -h, --help      Show this help
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dir)
      shift
      PREFIX="${1:?--dir needs a directory}"
      ;;
    --tag)
      shift
      TAG="${1:?--tag needs a tag name}"
      ;;
    --yes|-y) ASSUME_YES=1 ;;
    --no-models) NO_MODELS=1 ;;
    --skip-start) SKIP_START=1 ;;
    --uninstall) DO_UNINSTALL=1 ;;
    --purge) PURGE=1 ;;
    --version)
      echo "cofimeddec-install ${INSTALLER_VERSION}"
      exit 0
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "[cofimeddec] unknown flag: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
  shift
done

log() { echo "[cofimeddec] $*"; }
warn() { echo "[cofimeddec] WARNING: $*" >&2; }
fail() { echo "[cofimeddec] ERROR: $*" >&2; exit 1; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || fail "'$1' is required but was not found on PATH"
}

confirm() {
  local prompt="$1"
  if [ "${ASSUME_YES}" -eq 1 ]; then
    return 0
  fi
  if [ ! -t 0 ]; then
    fail "refusing '${prompt}' without a TTY. Re-run with --yes."
  fi
  local reply=""
  printf '%s [y/N] ' "${prompt}"
  read -r reply
  case "${reply}" in
    y|Y|yes|YES) return 0 ;;
    *) fail "aborted" ;;
  esac
}

have_sudo() {
  command -v sudo >/dev/null 2>&1
}

run_sudo() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  else
    have_sudo || fail "sudo is required for: $*"
    sudo "$@"
  fi
}

expand_prefix() {
  mkdir -p "${PREFIX}"
  PREFIX="$(cd "${PREFIX}" && pwd)"
  APP_DIR="${PREFIX}/app"
  MODELS_DIR="${PREFIX}/models"
  VENDOR_DIR="${PREFIX}/vendor"
  BIN_DIR="${PREFIX}/bin"
  CONFIG_FILE="${PREFIX}/config.env"
  VERSION_FILE="${PREFIX}/version"
  STORE_DIR="${APP_DIR}/DATA/store"
  USER_BIN="${HOME}/.local/bin"
}

detect_platform() {
  need_cmd uname
  OS="$(uname -s)"
  ARCH="$(uname -m)"
  case "${OS}/${ARCH}" in
    Darwin/arm64)
      PLAT="darwin-arm64"
      NODE_ARCH="darwin-arm64"
      LLAMA_ASSET_SUFFIX="bin-macos-arm64.tar.gz"
      ;;
    Darwin/x86_64)
      PLAT="darwin-x64"
      NODE_ARCH="darwin-x64"
      # ggml-org does not ship a macOS x64 CPU tarball; Homebrew provides llama-server.
      LLAMA_ASSET_SUFFIX=""
      ;;
    Linux/x86_64)
      PLAT="linux-x64"
      NODE_ARCH="linux-x64"
      LLAMA_ASSET_SUFFIX="bin-ubuntu-x64.tar.gz"
      ;;
    Linux/aarch64|Linux/arm64)
      PLAT="linux-arm64"
      NODE_ARCH="linux-arm64"
      LLAMA_ASSET_SUFFIX="bin-ubuntu-arm64.tar.gz"
      ;;
    *)
      fail "unsupported platform ${OS}/${ARCH}. Need macOS arm64/x86_64 or Linux x86_64/arm64."
      ;;
  esac
  log "platform ${PLAT} (${OS}/${ARCH})"
}

AUTH_HEADER=()
setup_auth() {
  if [ -n "${GITHUB_TOKEN:-}" ]; then
    AUTH_HEADER=(-H "Authorization: Bearer ${GITHUB_TOKEN}")
  elif [ -n "${GH_TOKEN:-}" ]; then
    AUTH_HEADER=(-H "Authorization: Bearer ${GH_TOKEN}")
  fi
}

curl_json() {
  curl -fsSL "${AUTH_HEADER[@]}" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "$1"
}

download() {
  local url="$1" out="$2"
  curl -fL --retry 3 --retry-delay 2 "${AUTH_HEADER[@]}" -o "${out}" "${url}" \
    || fail "download failed: ${url}"
}

human_bytes() {
  local bytes="$1"
  if command -v numfmt >/dev/null 2>&1; then
    numfmt --to=iec --suffix=B "${bytes}"
  else
    awk -v b="${bytes}" 'BEGIN {
      split("B KB MB GB TB", u, " ");
      i=1; while (b>=1024 && i<5) { b/=1024; i++ }
      printf "%.1f%s", b, u[i]
    }'
  fi
}

node_major_or_empty() {
  if ! command -v node >/dev/null 2>&1; then
    echo ""
    return 0
  fi
  node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo ""
}

ensure_path_has() {
  case ":${PATH}:" in
    *":$1:"*) ;;
    *) export PATH="$1:${PATH}" ;;
  esac
}

install_homebrew_if_needed() {
  if command -v brew >/dev/null 2>&1; then
    return 0
  fi
  confirm "Homebrew is missing. Install Homebrew now (may use sudo)?"
  need_cmd curl
  NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" \
    || fail "Homebrew install failed"
  if [ -x /opt/homebrew/bin/brew ]; then
    # shellcheck disable=SC1091
    eval "$(/opt/homebrew/bin/brew shellenv)"
  elif [ -x /usr/local/bin/brew ]; then
    # shellcheck disable=SC1091
    eval "$(/usr/local/bin/brew shellenv)"
  fi
  command -v brew >/dev/null 2>&1 || fail "brew not on PATH after install"
}

install_node_macos() {
  local major
  major="$(node_major_or_empty)"
  if [ -n "${major}" ] && [ "${major}" -ge 24 ]; then
    log "Node $(node --version) already installed"
    return 0
  fi
  install_homebrew_if_needed
  confirm "Install Node.js 24+ with Homebrew?"
  brew install node@24 2>/dev/null || brew install node || fail "brew install node failed"
  if brew --prefix node@24 >/dev/null 2>&1; then
    ensure_path_has "$(brew --prefix node@24)/bin"
  fi
  major="$(node_major_or_empty)"
  if [ -z "${major}" ] || [ "${major}" -lt 24 ]; then
    fail "Node 24+ still missing after brew install"
  fi
  log "Node $(node --version)"
}

install_node_linux() {
  local major node_base node_url
  if [ -x "${VENDOR_DIR}/node/bin/node" ]; then
    ensure_path_has "${VENDOR_DIR}/node/bin"
  fi
  major="$(node_major_or_empty)"
  if [ -n "${major}" ] && [ "${major}" -ge 24 ]; then
    log "Node $(node --version) already installed"
    return 0
  fi

  node_base="node-v${NODE_VERSION}-${NODE_ARCH}"
  node_url="https://nodejs.org/dist/v${NODE_VERSION}/${node_base}.tar.xz"
  log "installing Node ${NODE_VERSION} official tarball into ${VENDOR_DIR}/node"
  mkdir -p "${VENDOR_DIR}"
  local tmp
  tmp="$(mktemp -d)"
  download "${node_url}" "${tmp}/node.tar.xz"
  tar -xJf "${tmp}/node.tar.xz" -C "${VENDOR_DIR}"
  rm -rf "${VENDOR_DIR}/node"
  mv "${VENDOR_DIR}/${node_base}" "${VENDOR_DIR}/node"
  rm -rf "${tmp}"
  ensure_path_has "${VENDOR_DIR}/node/bin"
  major="$(node_major_or_empty)"
  if [ -n "${major}" ] && [ "${major}" -ge 24 ]; then
    log "Node $(node --version) (vendor)"
    return 0
  fi

  warn "official Node tarball did not provide node 24+; trying NodeSource (needs sudo)"
  confirm "Install Node.js 24.x from NodeSource using sudo?"
  need_cmd curl
  tmp="$(mktemp)"
  download "https://deb.nodesource.com/setup_24.x" "${tmp}"
  run_sudo bash "${tmp}"
  rm -f "${tmp}"
  if command -v apt-get >/dev/null 2>&1; then
    run_sudo apt-get install -y nodejs
  elif command -v dnf >/dev/null 2>&1; then
    run_sudo dnf install -y nodejs
  else
    fail "NodeSource setup ran, but no apt-get/dnf available to install nodejs"
  fi
  major="$(node_major_or_empty)"
  if [ -z "${major}" ] || [ "${major}" -lt 24 ]; then
    fail "Node 24+ still missing"
  fi
  log "Node $(node --version)"
}

find_llama_server() {
  if command -v llama-server >/dev/null 2>&1; then
    command -v llama-server
    return 0
  fi
  if [ -x "${VENDOR_DIR}/llama/llama-server" ]; then
    echo "${VENDOR_DIR}/llama/llama-server"
    return 0
  fi
  # Homebrew formula layout varies by version.
  if command -v brew >/dev/null 2>&1; then
    local p
    for p in \
      "$(brew --prefix llama.cpp 2>/dev/null)/bin/llama-server" \
      "$(brew --prefix llama.cpp 2>/dev/null)/libexec/llama.cpp/llama-server" \
      /opt/homebrew/bin/llama-server \
      /usr/local/bin/llama-server
    do
      if [ -n "${p}" ] && [ -x "${p}" ]; then
        echo "${p}"
        return 0
      fi
    done
  fi
  echo ""
}

install_llama_macos() {
  local bin
  bin="$(find_llama_server)"
  if [ -n "${bin}" ]; then
    log "llama-server already at ${bin}"
    LLAMA_BIN="${bin}"
    return 0
  fi
  install_homebrew_if_needed
  confirm "Install llama.cpp (llama-server) with Homebrew?"
  brew install llama.cpp || fail "brew install llama.cpp failed"
  bin="$(find_llama_server)"
  [ -n "${bin}" ] || fail "llama-server not found after brew install llama.cpp"
  LLAMA_BIN="${bin}"
  log "llama-server at ${LLAMA_BIN}"
}

latest_llama_build_tag() {
  local suffix="$1"
  curl_json "${LLAMA_API}/releases?per_page=15" | python3 -c '
import json, sys
suffix = sys.argv[1]
for rel in json.load(sys.stdin):
    tag = rel.get("tag_name") or ""
    if not tag.startswith("b"):
        continue
    for a in rel.get("assets") or []:
        name = a.get("name") or ""
        if name == f"llama-{tag}-{suffix}" or name.endswith(suffix) and name.startswith(f"llama-{tag}-"):
            print(tag)
            sys.exit(0)
sys.exit(1)
' "${suffix}"
}

install_llama_linux() {
  local bin tag asset url tmp top
  bin="$(find_llama_server)"
  if [ -n "${bin}" ]; then
    log "llama-server already at ${bin}"
    LLAMA_BIN="${bin}"
    return 0
  fi
  [ -n "${LLAMA_ASSET_SUFFIX}" ] || fail "no Linux llama.cpp asset mapping for ${PLAT}"
  log "fetching llama.cpp prebuilt (${LLAMA_ASSET_SUFFIX})"
  tag="$(latest_llama_build_tag "${LLAMA_ASSET_SUFFIX}")" \
    || fail "could not find a ggml-org/llama.cpp release asset for ${LLAMA_ASSET_SUFFIX}"
  asset="llama-${tag}-${LLAMA_ASSET_SUFFIX}"
  url="https://github.com/${LLAMA_REPO}/releases/download/${tag}/${asset}"
  tmp="$(mktemp -d)"
  download "${url}" "${tmp}/${asset}"
  mkdir -p "${VENDOR_DIR}"
  rm -rf "${VENDOR_DIR}/llama"
  tar -xzf "${tmp}/${asset}" -C "${tmp}"
  top=""
  while IFS= read -r -d '' candidate; do
    top="${candidate}"
    break
  done < <(find "${tmp}" -maxdepth 2 -type f -name llama-server -print0)
  [ -n "${top}" ] || fail "llama-server missing from ${asset}"
  mkdir -p "${VENDOR_DIR}/llama"
  # Keep shared libs beside the binary.
  cp -a "$(dirname "${top}")"/. "${VENDOR_DIR}/llama/"
  chmod +x "${VENDOR_DIR}/llama/llama-server"
  rm -rf "${tmp}"
  LLAMA_BIN="${VENDOR_DIR}/llama/llama-server"
  # Ensure bundled libs resolve.
  if [ -d "${VENDOR_DIR}/llama" ]; then
    export LD_LIBRARY_PATH="${VENDOR_DIR}/llama${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}"
  fi
  [ -x "${LLAMA_BIN}" ] || fail "llama-server not executable at ${LLAMA_BIN}"
  log "llama-server at ${LLAMA_BIN} (${tag})"
}

install_model() {
  local name url bytes dest
  name="${COFIMEDDEC_MODEL_NAME:-${DEFAULT_MODEL_NAME}}"
  url="${COFIMEDDEC_MODEL_URL:-${DEFAULT_MODEL_URL}}"
  bytes="${COFIMEDDEC_MODEL_BYTES:-${DEFAULT_MODEL_BYTES}}"
  mkdir -p "${MODELS_DIR}"
  dest="${MODELS_DIR}/${name}"
  MODEL_PATH="${dest}"
  if [ -f "${dest}" ]; then
    log "model already present: ${dest}"
    return 0
  fi
  if [ "${NO_MODELS}" -eq 1 ]; then
    log "skipping model download (--no-models); expected path ${dest}"
    return 0
  fi
  confirm "Download default model ${name} ($(human_bytes "${bytes}")) to ${dest}?"
  log "downloading ${name} (about $(human_bytes "${bytes}"))..."
  download "${url}" "${dest}.partial"
  mv "${dest}.partial" "${dest}"
  log "model ready: ${dest}"
}

parse_release_asset() {
  local json="$1"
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
}

install_app_release() {
  local url release_json asset_line status rel_tag asset_name asset_url tmp keep_store
  if [ -n "${TAG}" ]; then
    url="${API_BASE}/releases/tags/${TAG}"
  else
    url="${API_BASE}/releases/latest"
  fi
  log "querying ${REPO} releases${TAG:+ (tag ${TAG})}..."
  release_json="$(curl_json "${url}")" || fail "could not fetch release metadata from ${REPO}"
  asset_line="$(parse_release_asset "${release_json}")" || fail "failed to parse release JSON"
  status="$(printf '%s' "${asset_line}" | cut -f1)"
  rel_tag="$(printf '%s' "${asset_line}" | cut -f2)"
  if [ "${status}" != "OK" ]; then
    fail "no cofimeddec-dist-*.tar.gz on release '${rel_tag:-unknown}'. Assets: $(printf '%s' "${asset_line}" | cut -f3-)"
  fi
  asset_name="$(printf '%s' "${asset_line}" | cut -f3)"
  asset_url="$(printf '%s' "${asset_line}" | cut -f4)"
  APP_TAG="${rel_tag}"
  log "release ${rel_tag} -> ${asset_name}"

  tmp="$(mktemp -d)"
  download "${asset_url}" "${tmp}/${asset_name}"
  if curl -fsSL "${AUTH_HEADER[@]}" -o "${tmp}/${asset_name}.sha256" "${asset_url}.sha256" 2>/dev/null; then
    if command -v sha256sum >/dev/null 2>&1; then
      ( cd "${tmp}" && sha256sum -c "${asset_name}.sha256" ) || fail "SHA-256 mismatch"
    elif command -v shasum >/dev/null 2>&1; then
      ( cd "${tmp}" && shasum -a 256 -c "${asset_name}.sha256" ) || fail "SHA-256 mismatch"
    fi
  fi

  keep_store="$(mktemp -d)"
  if [ -d "${STORE_DIR}" ]; then
    log "preserving user data in DATA/store"
    cp -a "${STORE_DIR}/." "${keep_store}/"
  fi

  # Extract to a staging dir then swap, so a partial extract cannot wipe the live app.
  rm -rf "${tmp}/extract"
  mkdir -p "${tmp}/extract"
  tar -xzf "${tmp}/${asset_name}" -C "${tmp}/extract"
  [ -d "${tmp}/extract/cofimeddec" ] || fail "archive missing cofimeddec/ directory"
  rm -rf "${APP_DIR}"
  mkdir -p "${PREFIX}"
  mv "${tmp}/extract/cofimeddec" "${APP_DIR}"
  mkdir -p "${STORE_DIR}"
  if [ -n "$(ls -A "${keep_store}" 2>/dev/null || true)" ]; then
    cp -a "${keep_store}/." "${STORE_DIR}/"
  fi
  rm -rf "${tmp}" "${keep_store}"
  chmod +x "${APP_DIR}/scripts/"*.sh 2>/dev/null || true
  printf '%s\n' "${rel_tag}" > "${VERSION_FILE}"
}

npm_install_app() {
  need_cmd node
  need_cmd npm
  local major
  major="$(node_major_or_empty)"
  if [ -z "${major}" ] || [ "${major}" -lt 24 ]; then
    fail "Node 24+ required, found $(node --version 2>/dev/null || echo none)"
  fi
  log "npm install --omit=dev in ${APP_DIR}"
  ( cd "${APP_DIR}" && npm install --omit=dev ) || fail "npm install failed"
}

write_config() {
  mkdir -p "${PREFIX}" "${MODELS_DIR}"
  MODEL_PATH="${MODEL_PATH:-${MODELS_DIR}/${DEFAULT_MODEL_NAME}}"
  LLAMA_BIN="${LLAMA_BIN:-$(find_llama_server)}"
  [ -n "${LLAMA_BIN}" ] || fail "CARI_LLAMA_BIN could not be resolved"
  cat > "${CONFIG_FILE}" <<EOF
# Generated by cofimeddec install.sh v${INSTALLER_VERSION}
# Safe to edit. Re-running the installer refreshes paths but keeps DATA/store.
export COFIMEDDEC_HOME="${PREFIX}"
export CARI_PROVIDER="local"
export CARI_LLAMA_BIN="${LLAMA_BIN}"
export CARI_LLAMA_MODEL="${MODEL_PATH}"
export CARI_LOCAL_URL="http://127.0.0.1:8080"
export CARI_PORT="${DEFAULT_PORT}"
export CARI_DB="${STORE_DIR}/cari_meddic.db"
export CARI_PID_DIR="\${TMPDIR:-/tmp}/cari"
EOF
  if [ -d "${VENDOR_DIR}/node/bin" ]; then
    echo "export PATH=\"${VENDOR_DIR}/node/bin:\$PATH\"" >> "${CONFIG_FILE}"
  fi
  if [ -d "${VENDOR_DIR}/llama" ]; then
    echo "export LD_LIBRARY_PATH=\"${VENDOR_DIR}/llama\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}\"" >> "${CONFIG_FILE}"
    echo "export DYLD_LIBRARY_PATH=\"${VENDOR_DIR}/llama\${DYLD_LIBRARY_PATH:+:\$DYLD_LIBRARY_PATH}\"" >> "${CONFIG_FILE}"
  fi
  log "wrote ${CONFIG_FILE}"
}

ensure_user_path_persistent() {
  mkdir -p "${USER_BIN}"
  ensure_path_has "${USER_BIN}"
  # Intentionally write $HOME/\$PATH for the user's interactive shells.
  # shellcheck disable=SC2016
  local line='export PATH="$HOME/.local/bin:$PATH"'
  local rc
  for rc in "${HOME}/.bashrc" "${HOME}/.zshrc" "${HOME}/.profile"; do
    if [ -f "${rc}" ] && grep -Fq '.local/bin' "${rc}"; then
      continue
    fi
    if [ -f "${rc}" ] || [ "${rc}" = "${HOME}/.profile" ] || [ "${rc}" = "${HOME}/.bashrc" ]; then
      touch "${rc}"
      if ! grep -Fq '.local/bin' "${rc}"; then
        printf '\n# CofiMEDDEC launcher\n%s\n' "${line}" >> "${rc}"
      fi
    fi
  done
}

write_launcher() {
  mkdir -p "${BIN_DIR}" "${USER_BIN}"
  cat > "${BIN_DIR}/cofimeddec" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="${ROOT}/config.env"
APP="${ROOT}/app"
# shellcheck disable=SC1090
[ -f "${CONFIG}" ] && . "${CONFIG}"
PORT="${CARI_PORT:-4317}"
URL="http://127.0.0.1:${PORT}"

usage() {
  cat <<USAGE
cofimeddec: manage the local CofiMEDDEC deal coach

Usage:
  cofimeddec start
  cofimeddec stop
  cofimeddec status
  cofimeddec env
  cofimeddec help
USAGE
}

cmd="${1:-help}"
case "${cmd}" in
  start)
    [ -d "${APP}" ] || { echo "app missing at ${APP}; re-run the installer" >&2; exit 1; }
    if curl -fs --max-time 2 "${URL}/api/health" >/dev/null 2>&1; then
      echo "already running at ${URL}"
      exit 0
    fi
    cd "${APP}"
    # Prefer vendor Node when the installer placed one.
    if [ -d "${ROOT}/vendor/node/bin" ]; then
      export PATH="${ROOT}/vendor/node/bin:${PATH}"
    fi
    if [ -d "${ROOT}/vendor/llama" ]; then
      export LD_LIBRARY_PATH="${ROOT}/vendor/llama${LD_LIBRARY_PATH:+:${LD_LIBRARY_PATH}}"
      export DYLD_LIBRARY_PATH="${ROOT}/vendor/llama${DYLD_LIBRARY_PATH:+:${DYLD_LIBRARY_PATH}}"
    fi
    if [ -x scripts/cari_start.sh ] && [ -n "${CARI_LLAMA_BIN:-}" ] && [ -x "${CARI_LLAMA_BIN}" ] && [ -f "${CARI_LLAMA_MODEL:-}" ]; then
      # Background the full local stack (app + llama-server when needed).
      nohup env PATH="${PATH}" LD_LIBRARY_PATH="${LD_LIBRARY_PATH:-}" DYLD_LIBRARY_PATH="${DYLD_LIBRARY_PATH:-}" \
        scripts/cari_start.sh local >/tmp/cofimeddec-start.log 2>&1 &
      echo $! > "${ROOT}/app.pid"
    else
      if [ ! -f "${CARI_LLAMA_MODEL:-}" ]; then
        echo "GGUF missing at ${CARI_LLAMA_MODEL:-unknown}; starting the web app only" >&2
      elif [ -z "${CARI_LLAMA_BIN:-}" ] || [ ! -x "${CARI_LLAMA_BIN}" ]; then
        echo "llama-server missing; starting the web app only" >&2
      fi
      nohup node COMPUTE/cari_server.ts >/tmp/cofimeddec-start.log 2>&1 &
      echo $! > "${ROOT}/app.pid"
    fi
    for _ in $(seq 1 60); do
      if curl -fs --max-time 2 "${URL}/api/health" >/dev/null 2>&1; then
        echo "started ${URL}"
        exit 0
      fi
      sleep 0.5
    done
    echo "start failed; see /tmp/cofimeddec-start.log" >&2
    exit 1
    ;;
  stop)
    if [ -x "${APP}/scripts/cari_stop.sh" ]; then
      "${APP}/scripts/cari_stop.sh" --all || true
    fi
    if [ -f "${ROOT}/app.pid" ]; then
      pid="$(cat "${ROOT}/app.pid" 2>/dev/null || true)"
      if [ -n "${pid}" ] && kill -0 "${pid}" 2>/dev/null; then
        kill "${pid}" 2>/dev/null || true
      fi
      rm -f "${ROOT}/app.pid"
    fi
    echo "stopped"
    ;;
  status)
    if curl -fsS --max-time 2 "${URL}/api/health"; then
      echo
    else
      echo "not running"
      exit 1
    fi
    ;;
  env)
    if [ -f "${CONFIG}" ]; then
      cat "${CONFIG}"
    else
      echo "missing ${CONFIG}" >&2
      exit 1
    fi
    ;;
  help|-h|--help)
    usage
    ;;
  *)
    usage >&2
    exit 2
    ;;
esac
EOF
  chmod +x "${BIN_DIR}/cofimeddec"
  ln -sfn "${BIN_DIR}/cofimeddec" "${USER_BIN}/cofimeddec"
  ensure_user_path_persistent
  log "launcher: ${BIN_DIR}/cofimeddec (symlink ${USER_BIN}/cofimeddec)"
}

health_check_and_start() {
  local url="http://127.0.0.1:${DEFAULT_PORT}"
  if [ "${SKIP_START}" -eq 1 ]; then
    log "skipping start (--skip-start)"
    return 0
  fi
  ensure_path_has "${BIN_DIR}"
  ensure_path_has "${USER_BIN}"
  "${BIN_DIR}/cofimeddec" stop >/dev/null 2>&1 || true
  "${BIN_DIR}/cofimeddec" start
  curl -fsS "${url}/api/health" >/dev/null || fail "health check failed at ${url}/api/health"
  log "health OK -> ${url}"
  echo
  echo "CofiMEDDEC is running at ${url}"
  echo "  stop:    cofimeddec stop"
  echo "  start:   cofimeddec start"
  echo "  status:  cofimeddec status"
  echo "  config:  ${CONFIG_FILE}"
  if [ "${NO_MODELS}" -eq 1 ] || [ ! -f "${MODEL_PATH}" ]; then
    echo "  note:    no GGUF installed yet; re-run without --no-models, or place a model at ${MODEL_PATH}"
  fi
}

do_uninstall() {
  expand_prefix
  log "uninstalling ${PREFIX}"
  if [ -x "${BIN_DIR}/cofimeddec" ]; then
    "${BIN_DIR}/cofimeddec" stop >/dev/null 2>&1 || true
  elif [ -x "${APP_DIR}/scripts/cari_stop.sh" ]; then
    "${APP_DIR}/scripts/cari_stop.sh" --all >/dev/null 2>&1 || true
  fi
  rm -f "${USER_BIN}/cofimeddec"
  if [ "${PURGE}" -eq 1 ]; then
    confirm "Delete ALL of ${PREFIX}, including models and user data?"
    rm -rf "${PREFIX}"
    log "purged ${PREFIX}"
    return 0
  fi
  # Keep models and DATA/store; remove app code, vendor, launcher, config.
  local keep
  keep="$(mktemp -d)"
  if [ -d "${STORE_DIR}" ]; then
    mkdir -p "${keep}/store"
    cp -a "${STORE_DIR}/." "${keep}/store/"
  fi
  if [ -d "${MODELS_DIR}" ]; then
    mkdir -p "${keep}/models"
    cp -a "${MODELS_DIR}/." "${keep}/models/"
  fi
  rm -rf "${APP_DIR}" "${VENDOR_DIR}" "${BIN_DIR}" "${CONFIG_FILE}" "${VERSION_FILE}" "${PREFIX}/app.pid"
  mkdir -p "${STORE_DIR}" "${MODELS_DIR}"
  if [ -d "${keep}/store" ]; then
    cp -a "${keep}/store/." "${STORE_DIR}/"
  fi
  if [ -d "${keep}/models" ]; then
    cp -a "${keep}/models/." "${MODELS_DIR}/"
  fi
  rm -rf "${keep}"
  # Remove empty prefix only if nothing remains of interest
  log "removed app/vendor/launcher; kept models and user data under ${PREFIX}"
  log "purge everything with: install.sh --uninstall --purge --yes"
}

main_install() {
  need_cmd curl
  need_cmd tar
  need_cmd mktemp
  if ! command -v python3 >/dev/null 2>&1; then
    fail "python3 is required for the installer (JSON parsing)"
  fi
  setup_auth
  detect_platform
  expand_prefix
  mkdir -p "${APP_DIR}" "${MODELS_DIR}" "${VENDOR_DIR}" "${BIN_DIR}" "${STORE_DIR}"

  case "${OS}" in
    Darwin)
      install_node_macos
      install_llama_macos
      ;;
    Linux)
      install_node_linux
      install_llama_linux
      ;;
  esac

  install_model
  install_app_release
  npm_install_app
  write_config
  write_launcher
  health_check_and_start

  cat <<EOF

[cofimeddec] install complete (installer ${INSTALLER_VERSION}, app ${APP_TAG:-unknown})
  home:    ${PREFIX}
  app:     ${APP_DIR}
  launcher:${USER_BIN}/cofimeddec
  guide:   https://github.com/keepdevops/CofiMEDDEC/blob/main/INSTALL.md
EOF
}

if [ "${DO_UNINSTALL}" -eq 1 ]; then
  do_uninstall
  exit 0
fi

main_install
