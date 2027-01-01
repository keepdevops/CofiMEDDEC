# CofiMEDDEC

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-00ccff?style=flat-square)](LICENSE)
[![Website](https://img.shields.io/badge/website-GitHub%20Pages-00ccff?style=flat-square)](https://keepdevops.github.io/CofiMEDDEC/)

**MEDDICC deal coach**: a local website where an AI agent interviews you about a deal, scores it with the framework you pick (MEDDICC plus Paper Process, BANT, CHAMP, or SPICED), and lists each gap with a fix and a question to ask the customer.

- [Website](https://keepdevops.github.io/CofiMEDDEC/)
- [Watch the demo](https://keepdevops.github.io/CofiMEDDEC/#demo)

This public repository holds the website, install guide, and release packages. Application source lives in a private repository.

## Install

One command (macOS or Linux):

```bash
curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash
```

That installs Node 24+ and `llama-server` when missing, downloads the app release, fetches the default local GGUF (about 10.6 GB, confirm or pass `--yes`), writes local-provider config, starts the app, and prints http://127.0.0.1:4317.

Skip the model download (app UI still starts):

```bash
curl -fsSL https://keepdevops.github.io/CofiMEDDEC/install.sh | bash -s -- --yes --no-models
```

Flags and platform notes: **[INSTALL.md](INSTALL.md)**.

```bash
cofimeddec start
cofimeddec stop
cofimeddec status
```

## System requirements

| Platform | Arch | Notes |
|---|---|---|
| macOS | `arm64`, `x86_64` | Primary target. Homebrew installs Node and `llama.cpp` when needed. |
| Linux | `x86_64`, `arm64` | Official Node tarball (NodeSource fallback) and ggml-org `llama-server` builds. |

Windows is not supported.

## License

Apache License 2.0. See [LICENSE](LICENSE). Copyright 2026 Bret Kuhne, Coficube LLC.
