# mcprobe

A portable [Mineflayer](https://github.com/PrismarineJS/mineflayer) CLI bot that connects to a Minecraft server using a **premium Microsoft account**, runs a list of commands from a `.txt` file (defaults to `/version` and `/plugin`), saves the chat output to JSON, and cleanly disconnects.

## Features

- **Portable**: All dependencies (`node_modules/`), saved account metadata, and Microsoft auth tokens (`.data/`) live strictly inside the project directory. No global installs required.
- **Microsoft Account Management**: `login`, `logout`, `use`, and `list` commands powered by `prismarine-auth` device-code login.
- **Automatic Login on Launch**: If no active account is saved, `mcprobe launch` automatically starts the Microsoft device-code login flow.
- **Auto-detect Version**: Automatically negotiates the Minecraft protocol version, with an optional `--version` override.
- **Non-colliding JSON Reports**: Output is saved to:
  ```text
  output/<server>/<server>.<DD-MM-YYYY>.json
  ```
  If a file for that server and date already exists, a numeric suffix (`1`, `2`, `3`, ...) is appended automatically.

## Setup

### Automatic Portable Setup (Recommended)

No global Node.js install is required. Run the setup script for your OS — it downloads a portable Node.js into `.runtime/node/` and installs dependencies into `node_modules/`:

- **Windows:**
  ```powershell
  .\setup.cmd
  ```
  *(or `powershell -ExecutionPolicy Bypass -File .\setup.ps1`)*
- **macOS / Linux:**
  ```bash
  chmod +x setup.sh mcprobe
  ./setup.sh
  ```

After setup finishes, run `.\mcprobe <args>` (Windows) or `./mcprobe <args>` (macOS / Linux). The wrappers automatically use `.runtime/node/` when present.

### Manual Setup

If you already have Node.js >= 18 installed:

```bash
npm install
```

Run via the local wrapper:

- Windows: `.\mcprobe <args>`
- macOS / Linux: `./mcprobe <args>`
- Cross-platform: `node bin/mcprobe.js <args>`

## Usage

### Manage Accounts

```bash
# Log in with a Microsoft account (device-code flow)
./mcprobe account login [username]

# List saved accounts (* marks the active account)
./mcprobe account list

# Switch the active account
./mcprobe account use <username>

# Remove an account and delete its cached tokens
./mcprobe account logout [username]
```

### Launch Against a Server

```bash
# Uses default commands (/version and /plugin)
./mcprobe launch play.example.com

# With a custom commands file
./mcprobe launch play.example.com:25565 -c commands.example.txt

# Optional flags
./mcprobe launch play.example.com -c commands.txt --version 1.21.4 --delay 3000 --timeout 30000
```

### Commands File Format

One command per line. Blank lines and `#` comments are ignored. A leading `/` is added automatically if omitted.

```text
# Example
/version
/plugin
```

## Output Format

Each run writes a JSON file to `output/<server>/<server>.<DD-MM-YYYY>[1|2|3...].json`:

```json
{
  "server": "play.example.com",
  "host": "play.example.com",
  "port": 25565,
  "account": "PlayerName",
  "minecraftVersion": "1.21.4",
  "startedAt": "2026-12-23T20:20:00.000Z",
  "finishedAt": "2026-12-23T20:20:06.000Z",
  "delayMs": 2500,
  "results": [
    {
      "command": "/version",
      "sentAt": "2026-12-23T20:20:01.000Z",
      "responses": ["This server is running ..."],
      "detailedResponses": [
        { "timestamp": "2026-12-23T20:20:01.120Z", "message": "This server is running ..." }
      ]
    }
  ]
}
```

## Privacy & Security

The `.data/` and `output/` directories are excluded via `.gitignore`. Never commit cached Microsoft authentication tokens.

## License

Licensed under [GPL-3.0-only](./LICENSE).
