'use strict';

const fs = require('fs');
const path = require('path');
const { OUTPUT_DIR } = require('./config');

/**
 * Sanitize a server string for safe use as a directory/file name.
 * Replaces characters invalid on Windows/POSIX filesystems (e.g. ':') with '_'.
 */
function sanitizeServerName(server) {
  return server.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
}

/**
 * Format a Date as DD-MM-YYYY.
 */
function formatDate(date = new Date()) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Compute a non-colliding output file path:
 *   <project root>/output/<server>/<server>.<DD-MM-YYYY>[1|2|3...].json
 */
function resolveOutputPath(server, date = new Date(), baseDir = OUTPUT_DIR) {
  const safeServer = sanitizeServerName(server);
  const serverDir = path.join(baseDir, safeServer);
  const dateStr = formatDate(date);
  const baseName = `${safeServer}.${dateStr}`;

  fs.mkdirSync(serverDir, { recursive: true });

  let candidate = path.join(serverDir, `${baseName}.json`);
  if (!fs.existsSync(candidate)) {
    return candidate;
  }

  let index = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(serverDir, `${baseName}${index}.json`);
    index += 1;
  }
  return candidate;
}

/**
 * Write JSON report to disk and return the saved file path.
 */
function saveReport(server, payload, date = new Date(), baseDir = OUTPUT_DIR) {
  const outputPath = resolveOutputPath(server, date, baseDir);
  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return outputPath;
}

module.exports = {
  sanitizeServerName,
  formatDate,
  resolveOutputPath,
  saveReport,
};
