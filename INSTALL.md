# Installing CofiMEDDEC

One-command install for a fresh machine.

| OS | Arch | How prereqs are installed |
|---|---|---|
| macOS | `arm64`, `x86_64` | Homebrew (`node`, `llama.cpp`), installing Homebrew if missing (with confirmation) |
| Linux | `x86_64`, `arm64` | Official Node.js 24 tarball into the install prefix (NodeSource + sudo if that fails); `llama-server` from [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) release assets |

Windows is not supported.

Default install root: `~/.cofimeddec` (override with `--dir` or `COFIMEDDEC_HOME`).

Releases: https://github.com/keepdevops/CofiMEDDEC/releases

---

## One-liner

```bash
curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash
```

What it does:

1. Detects macOS/Linux and CPU arch
2. Installs Node.js 24+ when missing (asks once before any sudo; `--yes` skips prompts)
3. Installs `llama-server` when missing (Homebrew on macOS, ggml-org prebuilt on Linux)
4. Downloads the default GGUF for local mode (`phi-4-Q5_K_M.gguf`, about 10.6 GB) unless `--no-models`
5. Downloads the latest `cofimeddec-dist-*.tar.gz` app release (keeps `DATA/store` on upgrade)
6. Runs `npm install --omit=dev`
7. Writes `~/.cofimeddec/config.env` with `CARI_PROVIDER=local`, `CARI_LLAMA_BIN`, and `CARI_LLAMA_MODEL`
8. Installs the `cofimeddec` launcher to `~/.local/bin`
9. Starts the app, health-checks `http://127.0.0.1:4317/api/health`, prints the URL

Useful flags:

```bash
bash install.sh --yes                 # no prompts (CI)
bash install.sh --no-models           # skip the ~10.6 GB GGUF
bash install.sh --dir ~/apps/cari     # custom install root
bash install.sh --tag v1.0.0          # pin an app release
bash install.sh --skip-start          # install only
bash install.sh --uninstall           # remove app/vendor/launcher; keep models + DB
bash install.sh --uninstall --purge   # delete the whole install root
bash install.sh --version
```

Non-interactive example:

```bash
curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash -s -- --yes --no-models
```

---

## After install

| Command | Purpose |
|---|---|
| `cofimeddec start` | Start the deal coach (local provider) |
| `cofimeddec stop` | Stop app and model server |
| `cofimeddec status` | Hit `/api/health` |
| `cofimeddec env` | Show `config.env` |

Open http://127.0.0.1:4317.

Config file: `~/.cofimeddec/config.env` (or `$COFIMEDDEC_HOME/config.env`).

Default model path: `~/.cofimeddec/models/phi-4-Q5_K_M.gguf`.

To use a different GGUF without reinstalling, set `CARI_LLAMA_MODEL` in `config.env`, or re-run the installer with:

```bash
COFIMEDDEC_MODEL_URL='https://...' COFIMEDDEC_MODEL_NAME='my.gguf' bash install.sh --yes
```

---

## Manual release download

If you prefer not to use the installer:

1. Download `cofimeddec-dist-<version>.tar.gz` from Releases
2. Extract and `npm install --omit=dev`
3. Install Node 24+, `llama-server`, and a GGUF yourself
4. Export `CARI_PROVIDER=local`, `CARI_LLAMA_BIN`, `CARI_LLAMA_MODEL`
5. Run `scripts/cari_start.sh local`

---

## Uninstall

```bash
curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash -s -- --uninstall --yes
```

Keeps models and SQLite data under the install root. Add `--purge` to delete everything.
