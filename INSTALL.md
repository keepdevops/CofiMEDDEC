# Installing CofiMEDDEC

End-user install for a fresh machine. Supported platforms come from the app start scripts and README (`scripts/cari_start.sh`, `scripts/cari_pids.sh`, macOS local-model examples):

| OS | Arch | Release asset |
|---|---|---|
| macOS | Apple Silicon or Intel (Node runs either) | `cofimeddec-dist-*.tar.gz` |
| Linux | `x86_64` or `arm64` | `cofimeddec-dist-*.tar.gz` |

Windows is not supported. The installer refuses unsupported kernels.

Releases are published on this repository:
https://github.com/keepdevops/CofiMEDDEC/releases

The tarball is a Node.js app package (TypeScript sources run with Node 24+). The same asset is used on macOS and Linux.

---

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | ≥ 24 | App server (`package.json` `engines`) |
| npm | ships with Node | Installs runtime dependencies from the release |
| curl, tar | any recent | Used by `install.sh` |
| llama.cpp `llama-server` + GGUF | optional | Only for `CARI_PROVIDER=local` |

Verify:

```bash
node -v        # v24+
npm -v
```

For a local model on a Mac (answers stay on the machine), also have:

```bash
# Defaults used by scripts/cari_start.sh local
# Override with CARI_LLAMA_BIN / CARI_LLAMA_MODEL if your paths differ
ls ~/llama.cpp/build/bin/llama-server
ls ~/agent-smith/models/phi-4-Q5_K_M.gguf
```

---

## Path 1: One-line installer (recommended)

From a supported Mac or Linux host:

```bash
curl -fsSL https://raw.githubusercontent.com/keepdevops/CofiMEDDEC/main/install.sh | bash
```

What it does:

1. Confirms the OS is macOS (`Darwin`) or Linux
2. Finds the newest GitHub Release asset matching `cofimeddec-dist-*.tar.gz` on `keepdevops/CofiMEDDEC`
3. Downloads and extracts it into `./cofimeddec` (or a directory you choose)
4. Runs `npm install --omit=dev` inside that directory

Useful flags (clone this repo first, or download `install.sh`):

```bash
./install.sh                     # latest release into ./cofimeddec
./install.sh --dir ~/apps        # extract under ~/apps/cofimeddec
./install.sh --tag v1.0.0        # pin a release tag
./install.sh --download-only     # fetch and extract, skip npm install
```

Then start:

```bash
cd cofimeddec                    # or: cd "$INSTALL_DIR/cofimeddec"

# Claude (answers go to Anthropic)
export ANTHROPIC_API_KEY=your-key
scripts/cari_start.sh

# Or keep answers on this Mac with a local model
scripts/cari_start.sh local
```

Open http://127.0.0.1:4317.

Stop with Ctrl-C in that terminal, or from another terminal run `scripts/cari_stop.sh` (`--all` also frees the app and model ports). `scripts/cari_start.sh --help` walks through setup and startup errors.

---

## Path 2: Manual release download

### macOS

1. Open https://github.com/keepdevops/CofiMEDDEC/releases
2. Download `cofimeddec-dist-<version>.tar.gz`
3. Extract and install dependencies:

```bash
tar -xzf cofimeddec-dist-*.tar.gz
cd cofimeddec
npm install --omit=dev
```

4. Start with Claude:

```bash
export ANTHROPIC_API_KEY=your-key
scripts/cari_start.sh
```

5. Or start with a local model (README defaults on a Mac):

```bash
scripts/cari_start.sh local
```

`scripts/cari_start.sh local` starts `llama-server` when needed, using:

| Variable | Default |
|---|---|
| `CARI_LLAMA_BIN` | `$HOME/llama.cpp/build/bin/llama-server` |
| `CARI_LLAMA_MODEL` | `$HOME/agent-smith/models/phi-4-Q5_K_M.gguf` |
| `CARI_LOCAL_URL` | `http://127.0.0.1:8080` |

Override those if your llama.cpp build or GGUF path differs:

```bash
CARI_LLAMA_BIN=/path/to/llama-server \
CARI_LLAMA_MODEL=/path/to/model.gguf \
scripts/cari_start.sh local
```

### Linux

Same release asset and steps as macOS. Install Node 24+, extract the tarball, run `npm install --omit=dev`, then `scripts/cari_start.sh` or `scripts/cari_start.sh local`.

For a local model on Linux, point `CARI_LLAMA_BIN` and `CARI_LLAMA_MODEL` at your `llama-server` binary and GGUF file. The macOS home-path defaults in the README are examples for the owner's Mac; they are not Linux paths.

---

## After install

| Goal | Command |
|---|---|
| Claude provider | `export ANTHROPIC_API_KEY=...` then `scripts/cari_start.sh` |
| Grok provider | `export XAI_API_KEY=...` (or `CARI_GROK_API_KEY`) then `scripts/cari_start.sh grok` |
| Local model | `scripts/cari_start.sh local` |
| Stop | `scripts/cari_stop.sh` or Ctrl-C |
| Help | `scripts/cari_start.sh --help` |

Optional environment variables (defaults from the app README):

| Variable | Default |
|---|---|
| `CARI_PROVIDER` | `claude` (or `grok`, `local`) |
| `CARI_PORT` | `4317` |
| `CARI_DB` | `DATA/store/cari_meddic.db` |
| `CARI_FALLBACK_PROVIDERS` | empty = auto across credentialed providers when primary is Claude/Grok (`local` stays local-only) |

Google Gmail / Calendar / Drive features need `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, with redirect URI `http://127.0.0.1:4317/api/google/callback`.

---

## Releases

Install packages are attached to GitHub Releases on this repository. Source code is not published in this repository tree.
