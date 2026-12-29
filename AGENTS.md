# AGENTS.md — Architectural Rules for `lonely2-host` (ElNino PS5 Host)

Strict engineering guardrails for AI coding agents working in `lonely2-host`.

## 1. Scope & Target Firmware
- **100% PS5-only** (ElNino WebKit chain targeting PS5 **14.00**, **14.10**, **14.22**, **14.23**; structured for future firmware additions via `src/firmware/offsets/` and `src/firmware/calibration/`).
- **Zero PS4 code, references, or binaries.** Keep completely isolated from `Lonely-host` (PS5 7.00–13.60 Relapse).

## 2. Core Exploit Stability
- **Do NOT modify core exploit primitives** (`src/webkit/*`, `src/native/*`, `src/core.js`, `src/userland.js`, `src/firmware/*`) when making UI, styling, or documentation changes.
- **Keep `elfldr.elf` at the site root** — the ElNino chain fetches it directly from root over plain HTTP.
- **Main-thread safety:** Avoid blocking DOM reflows, heavy animations, or unsupported modern JS syntax in PS5 WebKit.
- **Zero bloat:** Keep the host plain static HTML/CSS/JS with zero npm/bundler dependencies.

## 3. Future Firmware Updates
- New firmware support belongs strictly in `src/firmware/offsets/<fw>.js`, `src/firmware/calibration/<fw>.js`, and `src/firmware/supported.js` + `src/firmware/impl.js`. Never guess offsets; verify against dumped firmware data.
