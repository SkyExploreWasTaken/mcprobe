'use strict';

const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(PROJECT_ROOT, '.data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const AUTH_CACHE_DIR = path.join(DATA_DIR, 'auth-cache');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');

const DEFAULT_COMMANDS = ['/version', '/plugin'];
const DEFAULT_PORT = 25565;
const DEFAULT_DELAY_MS = 2500;
const DEFAULT_TIMEOUT_MS = 30000;

module.exports = {
  PROJECT_ROOT,
  DATA_DIR,
  ACCOUNTS_FILE,
  AUTH_CACHE_DIR,
  OUTPUT_DIR,
  DEFAULT_COMMANDS,
  DEFAULT_PORT,
  DEFAULT_DELAY_MS,
  DEFAULT_TIMEOUT_MS,
};
