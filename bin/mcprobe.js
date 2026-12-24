#!/usr/bin/env node
'use strict';

const { Command } = require('commander');
const {
  loginAccount,
  logoutAccount,
  useAccount,
  listAccounts,
  getActiveAccount,
} = require('../src/accounts');
const { loadCommands, runBot } = require('../src/bot');
const { saveReport } = require('../src/output');
const { DEFAULT_DELAY_MS, DEFAULT_TIMEOUT_MS } = require('../src/config');

const program = new Command();

program
  .name('mcprobe')
  .description('Portable Mineflayer CLI bot to run commands on a Minecraft server and save outputs to JSON.')
  .version('1.0.0');

program
  .command('launch')
  .description('Connect to a server, execute commands, save output to JSON, and disconnect.')
  .argument('<server>', 'Target Minecraft server address (host or host:port)')
  .option('-c, --commands <file>', 'Path to a .txt file with one command per line (defaults to /version and /plugin)')
  .option('--version <mcVersion>', 'Override Minecraft version (defaults to auto-detect)')
  .option('--delay <ms>', 'Wait window in ms after each command', (v) => Number(v), DEFAULT_DELAY_MS)
  .option('--timeout <ms>', 'Connection timeout in ms', (v) => Number(v), DEFAULT_TIMEOUT_MS)
  .action(async (server, options) => {
    try {
      const commands = loadCommands(options.commands);
      let account = getActiveAccount();

      if (!account) {
        console.log('[mcprobe] No active Microsoft account found. Starting login...');
        account = await loginAccount('default');
        console.log(`[mcprobe] Logged in as ${account.username}`);
      } else {
        console.log(`[mcprobe] Using account: ${account.username}`);
      }

      console.log(`[mcprobe] Connecting to ${server} (${commands.length} command(s))...`);
      const report = await runBot({
        server,
        commands,
        account,
        version: options.version,
        delayMs: options.delay,
        timeoutMs: options.timeout,
      });

      const savedPath = saveReport(server, report);
      console.log(`[mcprobe] Output saved to: ${savedPath}`);
      console.log('[mcprobe] Disconnected cleanly.');
    } catch (err) {
      console.error(`[mcprobe] Error: ${err.message}`);
      process.exitCode = 1;
    }
  });

program
  .command('account')
  .description('Manage saved Microsoft accounts (login, logout, use, list).')
  .argument('<action>', 'Action: login | logout | use | list')
  .argument('[username]', 'Optional username/identifier')
  .action(async (action, username) => {
    try {
      const normalized = action.toLowerCase();

      if (normalized === 'login') {
        const account = await loginAccount(username);
        console.log(`[mcprobe] Logged in and activated: ${account.username}`);
      } else if (normalized === 'logout') {
        const removed = logoutAccount(username);
        console.log(`[mcprobe] Logged out and removed cached tokens for: ${removed}`);
      } else if (normalized === 'use') {
        const account = useAccount(username);
        console.log(`[mcprobe] Active account set to: ${account.username}`);
      } else if (normalized === 'list') {
        const { accounts } = listAccounts();
        if (accounts.length === 0) {
          console.log('[mcprobe] No saved accounts. Run "mcprobe account login [username]" to add one.');
          return;
        }
        for (const acc of accounts) {
          const marker = acc.active ? '* ' : '  ';
          console.log(`${marker}${acc.username}${acc.uuid ? ` (${acc.uuid})` : ''}`);
        }
      } else {
        console.error(`[mcprobe] Unknown account action "${action}". Expected: login, logout, use, or list.`);
        process.exitCode = 1;
      }
    } catch (err) {
      console.error(`[mcprobe] Error: ${err.message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync(process.argv);
