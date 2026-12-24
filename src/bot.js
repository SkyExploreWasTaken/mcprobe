'use strict';

const fs = require('fs');
const mineflayer = require('mineflayer');
const { DEFAULT_COMMANDS, DEFAULT_PORT, DEFAULT_DELAY_MS, DEFAULT_TIMEOUT_MS } = require('./config');

/**
 * Parse a server string like "play.example.com" or "play.example.com:25566".
 */
function parseServerAddress(server) {
  const trimmed = server.trim();
  const lastColon = trimmed.lastIndexOf(':');
  if (lastColon > 0 && lastColon < trimmed.length - 1) {
    const maybePort = trimmed.slice(lastColon + 1);
    if (/^\d+$/.test(maybePort)) {
      return {
        host: trimmed.slice(0, lastColon),
        port: Number(maybePort),
      };
    }
  }
  return { host: trimmed, port: DEFAULT_PORT };
}

/**
 * Load commands from a .txt file (ignoring blank lines and # comments).
 * Falls back to DEFAULT_COMMANDS when no file path is provided.
 */
function loadCommands(filePath) {
  if (!filePath) {
    return [...DEFAULT_COMMANDS];
  }
  if (!fs.existsSync(filePath)) {
    throw new Error(`Commands file not found: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => (line.startsWith('/') ? line : `/${line}`));

  if (lines.length === 0) {
    return [...DEFAULT_COMMANDS];
  }
  return lines;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Connect to a Minecraft server with a premium Microsoft account,
 * execute each command, collect chat responses during each wait window,
 * and cleanly disconnect.
 */
async function runBot({
  server,
  commands,
  account,
  version,
  delayMs = DEFAULT_DELAY_MS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const { host, port } = parseServerAddress(server);

  const botOptions = {
    host,
    port,
    auth: 'microsoft',
    username: account.identifier || account.username,
    profilesFolder: account.cacheDir,
    onMsaCode: (res) => {
      console.log('');
      console.log('=== Microsoft Login Required ===');
      console.log(`Open: ${res.verification_uri}`);
      console.log(`Enter code: ${res.user_code}`);
      console.log('================================');
      console.log('');
    },
  };

  if (version) {
    botOptions.version = version;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let activeBuffer = null;

    const bot = mineflayer.createBot(botOptions);

    const connectTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          bot.quit('Connection timed out');
        } catch {
          // ignore
        }
        reject(new Error(`Timed out connecting to ${host}:${port} after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    const cleanup = () => {
      clearTimeout(connectTimer);
    };

    bot.on('messagestr', (message) => {
      if (activeBuffer && typeof message === 'string') {
        activeBuffer.push({
          timestamp: new Date().toISOString(),
          message,
        });
      }
    });

    bot.on('kicked', (reason) => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error(`Kicked from server: ${typeof reason === 'string' ? reason : JSON.stringify(reason)}`));
      }
    });

    bot.on('error', (err) => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(err);
      }
    });

    bot.once('spawn', async () => {
      cleanup();
      const startedAt = new Date().toISOString();
      const results = [];

      try {
        // Brief pause after spawn so MOTD/join messages settle.
        await sleep(1000);

        for (const cmd of commands) {
          activeBuffer = [];
          const sentAt = new Date().toISOString();
          console.log(`[mcprobe] Sending: ${cmd}`);
          bot.chat(cmd);
          await sleep(delayMs);

          results.push({
            command: cmd,
            sentAt,
            responses: activeBuffer.map((r) => r.message),
            detailedResponses: activeBuffer,
          });
          activeBuffer = null;
        }

        const report = {
          server,
          host,
          port,
          account: bot.username || account.username,
          minecraftVersion: bot.version || version || 'unknown',
          startedAt,
          finishedAt: new Date().toISOString(),
          delayMs,
          results,
        };

        settled = true;
        bot.quit('mcprobe completed');
        resolve(report);
      } catch (err) {
        settled = true;
        try {
          bot.quit('mcprobe error');
        } catch {
          // ignore
        }
        reject(err);
      }
    });
  });
}

module.exports = {
  parseServerAddress,
  loadCommands,
  runBot,
};
