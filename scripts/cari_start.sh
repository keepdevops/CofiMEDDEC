#!/usr/bin/env bash
# Start the MEDDICC deal coach. Usage: scripts/cari_start.sh [claude|grok|local]
set -euo pipefail

info() { echo "[cari] $*"; }
fail() { echo "[cari] $*" >&2; exit 1; }

# Help comes first, so asking for it never installs or starts anything.
help_file="$(dirname "${BASH_SOURCE[0]}")/cari_help.txt"
for arg in "$@"; do
  case "$arg" in
    -h | --help | help)
      cat "$help_file" || fail "Cannot read $help_file"
      exit 0
      ;;
    -*)
      echo "[cari] Unknown option '$arg'" >&2
      cat "$help_file" >&2 || fail "Cannot read $help_file"
      exit 2
      ;;
  esac
done

cd "$(dirname "${BASH_SOURCE[0]}")/.." || fail "Cannot find the project folder"
# shellcheck source=cari_pids.sh
source "$(dirname "${BASH_SOURCE[0]}")/cari_pids.sh"

export CARI_PROVIDER="${1:-${CARI_PROVIDER:-claude}}"
CARI_LOCAL_URL="${CARI_LOCAL_URL:-http://127.0.0.1:8080}"
CARI_LLAMA_BIN="${CARI_LLAMA_BIN:-$HOME/llama.cpp/build/bin/llama-server}"
CARI_LLAMA_MODEL="${CARI_LLAMA_MODEL:-$HOME/agent-smith/models/phi-4-Q5_K_M.gguf}"
CARI_LLAMA_WAIT="${CARI_LLAMA_WAIT:-180}"
CARI_LLAMA_LOG="${TMPDIR:-/tmp}/cari_llama.log"
llama_pid=""
app_pid=""
interrupted=0
wrote_llama_pid=0

cleanup() {
  local pid tries
  for pid in $app_pid $llama_pid; do
    # Ctrl-C already reached the children. A second signal makes llama-server abort.
    tries=0
    while ((interrupted && tries < 20)) && kill -0 "$pid" 2>/dev/null; do
      sleep 0.5
      tries=$((tries + 1))
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid" || echo "[cari] Could not stop process $pid" >&2
      wait "$pid" || info "Process $pid stopped"
    fi
  done
  rm -f "$(cari_app_pid_file)"
  if ((wrote_llama_pid)); then
    rm -f "$(cari_llama_pid_file)"
  fi
  cari_cleanup_pid_dir
}
trap cleanup EXIT
trap 'interrupted=1; exit 130' INT
trap 'exit 143' TERM

llama_ready() { curl -fs --max-time 2 "${CARI_LOCAL_URL%/}/health" >/dev/null; }

start_llama() {
  if llama_ready; then
    info "Using the model server already running at $CARI_LOCAL_URL"
    return
  fi
  local address="${CARI_LOCAL_URL#http://}"
  address="${address%%/*}"
  local host="${address%:*}" port="${address##*:}"
  case "$host" in
    127.0.0.1 | localhost) ;;
    *) fail "No model server at $CARI_LOCAL_URL, and only a local one can be started here" ;;
  esac
  [[ "$port" =~ ^[0-9]+$ ]] || fail "CARI_LOCAL_URL needs a port, got $CARI_LOCAL_URL"
  [[ -x "$CARI_LLAMA_BIN" ]] || fail "llama-server not found at $CARI_LLAMA_BIN (set CARI_LLAMA_BIN)"
  [[ -f "$CARI_LLAMA_MODEL" ]] || fail "Model not found at $CARI_LLAMA_MODEL (set CARI_LLAMA_MODEL)"

  info "Loading the model. Log: $CARI_LLAMA_LOG"
  "$CARI_LLAMA_BIN" -m "$CARI_LLAMA_MODEL" --host "$host" --port "$port" -c 8192 >"$CARI_LLAMA_LOG" 2>&1 &
  llama_pid=$!
  cari_write_pid "$(cari_llama_pid_file)" "$llama_pid" || fail "Cannot write llama PID file"
  wrote_llama_pid=1

  local waited=0
  until llama_ready 2>/dev/null; do
    if ! kill -0 "$llama_pid" 2>/dev/null || ((waited >= CARI_LLAMA_WAIT)); then
      tail -n 20 "$CARI_LLAMA_LOG" >&2
      fail "Model server did not become ready after ${waited}s"
    fi
    sleep 2
    waited=$((waited + 2))
  done
  info "Model ready"
}

command -v node >/dev/null || fail "Node is not installed (version 24 or newer is required)"
node_major="$(node -p 'process.versions.node.split(".")[0]')"
((node_major >= 24)) || fail "Node 24 or newer is required, found $(node --version)"

if [[ ! -d node_modules ]]; then
  info "Installing dependencies"
  npm install || fail "npm install failed"
fi

case "$CARI_PROVIDER" in
  claude)
    [[ -n "${ANTHROPIC_API_KEY:-}" ]] ||
      fail "Set ANTHROPIC_API_KEY, or run: scripts/cari_start.sh local"
    ;;
  grok)
    [[ -n "${XAI_API_KEY:-}${GROK_API_KEY:-}" ]] ||
      fail "Set XAI_API_KEY, or run: scripts/cari_start.sh local"
    ;;
  local)
    command -v curl >/dev/null || fail "curl is not installed"
    export CARI_LOCAL_URL
    start_llama
    ;;
  *) fail "Unknown provider '$CARI_PROVIDER' (use claude, grok or local)" ;;
esac

# Run in the background and wait, so a stop signal is handled right away.
node COMPUTE/cari_server.ts &
app_pid=$!
cari_write_pid "$(cari_app_pid_file)" "$app_pid" || fail "Cannot write app PID file"
info "App PID $app_pid (stop with scripts/cari_stop.sh)"
status=0
wait "$app_pid" || status=$?
((status == 0)) || echo "[cari] The server exited with status $status" >&2
exit "$status"
