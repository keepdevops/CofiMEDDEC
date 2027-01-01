# CofiMEDDEC

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-00ccff?style=flat-square)](LICENSE)
[![Website](https://img.shields.io/badge/website-GitHub%20Pages-00ccff?style=flat-square)](https://keepdevops.github.io/CofiMEDDEC/)

**MEDDICC deal coach**: a local website where an AI agent interviews you about a deal, scores it with the framework you pick (MEDDICC plus Paper Process, BANT, CHAMP, or SPICED), and lists each gap with a fix and a question to ask the customer.

- [Website](https://keepdevops.github.io/CofiMEDDEC/)
- [Watch the demo](https://keepdevops.github.io/CofiMEDDEC/#demo)

This public repository holds the website, install guide, and release packages. Application source lives in a private repository.

## Install

Step-by-step setup for each supported platform: **[INSTALL.md](INSTALL.md)**.

Quick path (downloads the latest release for your machine):

```bash
curl -fsSL https://raw.githubusercontent.com/keepdevops/CofiMEDDEC/main/install.sh | bash
```

Or clone this repo and run `./install.sh` yourself.

## System requirements

| Platform | Notes |
|---|---|
| macOS | Primary target. Local-model path in the docs uses macOS home paths for `llama-server` and a GGUF model. |
| Linux | Same Node package and start scripts (`scripts/cari_pids.sh` supports macOS and Linux). |

Also needed:

- Node.js 24 or newer
- One of: an Anthropic API key, an xAI (Grok) API key, or [llama.cpp](https://github.com/ggml-org/llama.cpp) with a GGUF model

Windows is not documented or supported by the start scripts in this project.

## License

Apache License 2.0. See [LICENSE](LICENSE). Copyright 2026 Bret Kuhne, Coficube LLC.
