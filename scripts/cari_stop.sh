#!/usr/bin/env bash
# Stop the MEDDICC deal coach and clean up PID files.
# Usage: scripts/cari_stop.sh [--llama|--all|--help]
set -euo pipefail

info() { echo "[cari] $*"; }
fail() { echo "[cari] $*" >&2; exit 1; }

script_dir="$(dirname "${BASH_SOURCE[0]}")"
# shellcheck source=cari_pids.sh
source "$script_dir/cari_pids.sh"

stop_llama=0
force_ports=0

usage() {
  cat <<'EOF'
Usage: scripts/cari_stop.sh [--llama|--all]
       scripts/cari_stop.sh --help

Stops the deal coach started by scripts/cari_start.sh and removes its PID files.

  (default)   Stop the Node app; also stop llama-server if cari_start.sh started it
              (a llama.pid file is present).
  --llama     Also stop llama-server from the PID file (same as when the file exists).
  --all       Stop app and llama from PID files, then free CARI_PORT and the local
              model port if something is still listening (last resort).

PID files live in $CARI_PID_DIR (default: ${TMPDIR:-/tmp}/cari).
EOF
}

for arg in "$@"; do
  case "$arg" in
    -h | --help | help)
      usage
      exit 0
      ;;
    --llama)
      stop_llama=1
      ;;
    --all)
      stop_llama=1
      force_ports=1
      ;;
    -*)
      echo "[cari] Unknown option '$arg'" >&2
      usage >&2
      exit 2
      ;;
    *)
      echo "[cari] Unexpected argument '$arg'" >&2
      usage >&2
      exit 2
      ;;
  esac
done

# Kill whatever is listening on host:port (127.0.0.1 only).
free_port() {
  local url="$1" label="$2"
  local address host port pids pid
  address="${url#http://}"
  address="${address%%/*}"
  host="${address%:*}"
  port="${address##*:}"
  case "$host" in
    127.0.0.1 | localhost) ;;
    *)
      info "Skipping $label on non-local $url"
      return 0
      ;;
  esac
  [[ "$port" =~ ^[0-9]+$ ]] || return 0

  pids=""
  if command -v lsof >/dev/null; then
    pids="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null || true)"
  elif command -v ss >/dev/null; then
    pids="$(ss -lptn "sport = :$port" 2>/dev/null | sed -n 's/.*pid=\([0-9]*\).*/\1/p' | sort -u || true)"
  fi
  if [[ -z "${pids//[$'\n']/}" ]]; then
    info "Nothing listening on $port ($label)"
    return 0
  fi
  for pid in $pids; do
    info "Stopping $label on port $port (pid $pid)"
    kill "$pid" 2>/dev/null || true
  done
  sleep 0.5
  for pid in $pids; do
    if cari_pid_alive "$pid"; then
      kill -9 "$pid" 2>/dev/null || true
    fi
  done
}

status=0
cari_stop_pid_file "$(cari_app_pid_file)" "deal coach" "cari_server" || status=1

if ((stop_llama)) || [[ -f "$(cari_llama_pid_file)" ]]; then
  cari_stop_pid_file "$(cari_llama_pid_file)" "llama-server" "llama-server" || status=1
fi

if ((force_ports)); then
  free_port "http://127.0.0.1:${CARI_PORT:-4317}" "deal coach"
  free_port "${CARI_LOCAL_URL:-http://127.0.0.1:8080}" "model server"
  rm -f "$(cari_app_pid_file)" "$(cari_llama_pid_file)"
fi

cari_cleanup_pid_dir
if ((status == 0)); then
  info "Shutdown complete"
fi
exit "$status"
