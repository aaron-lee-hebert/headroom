# Headroom

Monitor your Claude Max subscription usage limits from your desktop.

Headroom reads your Claude Code OAuth credentials and displays your 5-hour session and weekly usage as live ring gauges, with optional desktop notifications when you approach your limits.

![Screenshot](docs/headroom_rings.png)
![Screenshot](docs/headroom_settings.png)

## Features

- **Dual ring gauges** — 5-hour session and 7-day weekly usage at a glance
- **Opus usage bar** — conditional display when Opus weekly usage is active
- **Desktop notifications** — configurable threshold alerts (e.g. notify at 80%)
- **System tray** — minimize to tray, click to restore
- **Auto-sync** — configurable poll interval (1–30 minutes)
- **Always on top** — optional pinned window mode
- **Launch at startup** — optional Windows autostart
- **Credential auto-detection** — reads `~/.claude/.credentials.json` automatically

## Installation

Download the latest installer from the [Releases](../../releases) page.

### Windows

Download and run the `.msi` installer. Headroom will appear in your Start menu and system tray.

## Building from Source

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Rust](https://rustup.rs/) 1.70+
- Platform-specific dependencies:
  - **Windows:** [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with C++ workload
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`)
  - **Linux:** `build-essential`, `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`

### Build

```bash
npm install
npm run tauri build
```

The installer will be output to `src-tauri/target/release/bundle/`.

## Development

```bash
# Start dev server with hot reload
npm run tauri dev

# Run tests
npm test

# Type-check only
npx vue-tsc --noEmit
```

## How It Works

Headroom reads your Claude Code OAuth token from `~/.claude/.credentials.json` (written by the `claude` CLI when you sign in). It polls the Anthropic usage API at your configured interval and displays the results.

All HTTP requests to the Anthropic API are made from the Rust backend — the webview never contacts external servers directly.

If you haven't signed in to Claude Code yet, run `claude` in your terminal first.

## Configuration

Open Settings (gear icon) to configure:

| Setting | Description | Default |
|---------|-------------|---------|
| Alert Threshold | Notify when session usage reaches this % (0 = off) | 80% |
| Poll Interval | How often to check usage | 5 min |
| Launch at startup | Start Headroom when Windows starts | Off |
| Always on top | Keep the window above other windows | Off |
| Credential File Override | Custom path to credentials file | Auto-detect |

## License

[MIT](LICENSE)
