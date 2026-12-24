'use strict';

const fs = require('fs');
const path = require('path');
const { Authflow, Titles } = require('prismarine-auth');
const { DATA_DIR, ACCOUNTS_FILE, AUTH_CACHE_DIR } = require('./config');

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(AUTH_CACHE_DIR, { recursive: true });
}

function loadStore() {
  ensureDirs();
  if (!fs.existsSync(ACCOUNTS_FILE)) {
    return { active: null, accounts: {} };
  }
  try {
    const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      active: parsed.active || null,
      accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
    };
  } catch {
    return { active: null, accounts: {} };
  }
}

function saveStore(store) {
  ensureDirs();
  fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(store, null, 2) + '\n', 'utf8');
}

function getCacheDirFor(userKey) {
  const safeKey = userKey.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '_');
  const dir = path.join(AUTH_CACHE_DIR, safeKey);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Trigger Microsoft device-code authentication via prismarine-auth.
 * All tokens are cached strictly inside <project root>/.data/auth-cache/<key>/.
 */
async function loginAccount(userIdentifier) {
  const store = loadStore();
  const key = (userIdentifier || 'default').trim();
  const cacheDir = getCacheDirFor(key);

  const authflow = new Authflow(
    key,
    cacheDir,
    {
      flow: 'live',
      authTitle: Titles.MinecraftNintendoSwitch,
      deviceType: 'Nintendo',
    },
    (res) => {
      console.log('');
      console.log('=== Microsoft Login Required ===');
      console.log(`Open: ${res.verification_uri}`);
      console.log(`Enter code: ${res.user_code}`);
      console.log('================================');
      console.log('');
    }
  );

  const token = await authflow.getMinecraftJavaToken({ fetchProfile: true });
  const profileName = (token.profile && token.profile.name) || key;
  const profileId = (token.profile && token.profile.id) || null;

  store.accounts[profileName] = {
    username: profileName,
    uuid: profileId,
    identifier: key,
    cacheDir,
    addedAt: new Date().toISOString(),
  };
  store.active = profileName;
  saveStore(store);

  return store.accounts[profileName];
}

function logoutAccount(username) {
  const store = loadStore();
  const target = username || store.active;
  if (!target) {
    throw new Error('No username provided and no active account is set.');
  }

  const matchedKey = Object.keys(store.accounts).find(
    (k) => k.toLowerCase() === target.toLowerCase()
  );
  if (!matchedKey) {
    throw new Error(`Account "${target}" not found.`);
  }

  const account = store.accounts[matchedKey];
  if (account.cacheDir && fs.existsSync(account.cacheDir)) {
    fs.rmSync(account.cacheDir, { recursive: true, force: true });
  }

  delete store.accounts[matchedKey];
  if (store.active === matchedKey) {
    const remaining = Object.keys(store.accounts);
    store.active = remaining.length > 0 ? remaining[0] : null;
  }
  saveStore(store);
  return matchedKey;
}

function useAccount(username) {
  if (!username) {
    throw new Error('Please specify a username to activate.');
  }
  const store = loadStore();
  const matchedKey = Object.keys(store.accounts).find(
    (k) => k.toLowerCase() === username.toLowerCase()
  );
  if (!matchedKey) {
    throw new Error(`Account "${username}" not found. Run "mcprobe account list" to see saved accounts.`);
  }
  store.active = matchedKey;
  saveStore(store);
  return store.accounts[matchedKey];
}

function listAccounts() {
  const store = loadStore();
  const items = Object.values(store.accounts).map((acc) => ({
    ...acc,
    active: acc.username === store.active,
  }));
  return { active: store.active, accounts: items };
}

function getActiveAccount() {
  const store = loadStore();
  if (!store.active || !store.accounts[store.active]) {
    return null;
  }
  return store.accounts[store.active];
}

module.exports = {
  loginAccount,
  logoutAccount,
  useAccount,
  listAccounts,
  getActiveAccount,
  getCacheDirFor,
};
