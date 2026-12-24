'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { sanitizeServerName, formatDate, resolveOutputPath, saveReport } = require('../src/output');
const { parseServerAddress, loadCommands } = require('../src/bot');

test('sanitizeServerName replaces invalid filename characters', () => {
  assert.equal(sanitizeServerName('play.example.com:25565'), 'play.example.com_25565');
});

test('formatDate formats DD-MM-YYYY', () => {
  const date = new Date(2026, 11, 23); // Dec 23, 2026
  assert.equal(formatDate(date), '23-12-2026');
});

test('resolveOutputPath appends numeric suffix when file already exists', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcprobe-test-'));
  try {
    const date = new Date(2026, 11, 23);
    const first = resolveOutputPath('example.com', date, tmpDir);
    assert.ok(first.endsWith(path.join('example.com', 'example.com.23-12-2026.json')));
    fs.writeFileSync(first, '{}');

    const second = resolveOutputPath('example.com', date, tmpDir);
    assert.ok(second.endsWith(path.join('example.com', 'example.com.23-12-20261.json')));
    fs.writeFileSync(second, '{}');

    const third = resolveOutputPath('example.com', date, tmpDir);
    assert.ok(third.endsWith(path.join('example.com', 'example.com.23-12-20262.json')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('saveReport writes formatted JSON', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcprobe-save-'));
  try {
    const file = saveReport('example.com', { ok: true }, new Date(2026, 11, 23), tmpDir);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(parsed, { ok: true });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('parseServerAddress handles host and host:port', () => {
  assert.deepEqual(parseServerAddress('play.example.com'), { host: 'play.example.com', port: 25565 });
  assert.deepEqual(parseServerAddress('play.example.com:25570'), { host: 'play.example.com', port: 25570 });
});

test('loadCommands returns defaults when omitted and parses file when supplied', () => {
  assert.deepEqual(loadCommands(undefined), ['/version', '/plugin']);

  const tmpFile = path.join(os.tmpdir(), `mcprobe-cmds-${Date.now()}.txt`);
  try {
    fs.writeFileSync(tmpFile, '# comment\n\nversion\n/list\n');
    assert.deepEqual(loadCommands(tmpFile), ['/version', '/list']);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});
