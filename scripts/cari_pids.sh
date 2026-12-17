# Shared PID helpers for cari_start.sh and cari_stop.sh. Source this file; do not run it.
# shellcheck shell=bash

cari_pid_dir() {
  echo "${CARI_PID_DIR:-${TMPDIR:-/tmp}/cari}"
}

cari_app_pid_file() { echo "$(cari_pid_dir)/app.pid"; }
cari_llama_pid_file() { echo "$(cari_pid_dir)/llama.pid"; }

cari_ensure_pid_dir() {
  mkdir -p "$(cari_pid_dir)" || return 1
}

# Write a PID file after the process has started.
cari_write_pid() {
  local file="$1" pid="$2"
  [[ -n "$pid" && "$pid" =~ ^[0-9]+$ ]] || return 1
  cari_ensure_pid_dir || return 1
  printf '%s\n' "$pid" >"$file"
}

# True if $1 is a running process (zombies count as already stopped).
cari_pid_alive() {
  local pid="$1" state
  [[ "$pid" =~ ^[0-9]+$ ]] || return 1
  kill -0 "$pid" 2>/dev/null || return 1
  state="$(ps -p "$pid" -o state= 2>/dev/null | tr -d '[:space:]')"
  # Z / Z+ / ZN… — already exited, waiting to be reaped.
  [[ "$state" == Z* ]] && return 1
  return 0
}

# Command line for a PID (best-effort across macOS and Linux).
cari_pid_cmd() {
  local pid="$1"
  ps -p "$pid" -o args= 2>/dev/null || ps -p "$pid" -o command= 2>/dev/null || true
}

# Stop the process in a PID file if it is still running, then remove the file.
# Args: pid_file, label, optional substring that must appear in the command line.
cari_stop_pid_file() {
  local file="$1" label="$2" expect="${3:-}"
  local pid cmd tries=0

  if [[ ! -f "$file" ]]; then
    return 0
  fi

  pid="$(tr -d '[:space:]' <"$file" 2>/dev/null || true)"
  if ! cari_pid_alive "$pid"; then
    rm -f "$file"
    echo "[cari] Cleared stale $label PID file"
    return 0
  fi

  cmd="$(cari_pid_cmd "$pid")"
  if [[ -n "$expect" && "$cmd" != *"$expect"* ]]; then
    echo "[cari] PID $pid in $file is not $label ($cmd); leaving it alone" >&2
    rm -f "$file"
    return 0
  fi

  echo "[cari] Stopping $label (pid $pid)"
  kill "$pid" 2>/dev/null || true
  while cari_pid_alive "$pid" && ((tries < 20)); do
    sleep 0.25
    tries=$((tries + 1))
  done
  if cari_pid_alive "$pid"; then
    echo "[cari] $label did not exit; sending SIGKILL" >&2
    kill -9 "$pid" 2>/dev/null || true
    sleep 0.25
  fi
  if cari_pid_alive "$pid"; then
    echo "[cari] Could not stop $label (pid $pid)" >&2
    return 1
  fi
  rm -f "$file"
  echo "[cari] $label stopped"
  return 0
}

# Remove empty PID dir when nothing is left.
cari_cleanup_pid_dir() {
  local dir
  dir="$(cari_pid_dir)"
  [[ -d "$dir" ]] || return 0
  rmdir "$dir" 2>/dev/null || true
}
