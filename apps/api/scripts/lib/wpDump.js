/**
 * Minimal streaming reader for a mysqldump/mariadb-dump `.sql(.gz)` file, so the WP
 * content can be read without a MySQL server. Column names come from each table's
 * CREATE TABLE block; rows are parsed from the extended INSERT ... VALUES tuples.
 *
 *   const { readTables } = require('./lib/wpDump');
 *   const t = await readTables(file, ['wp_posts', 'wp_postmeta'], { filter: { wp_posts: (r) => ... } });
 */
const fs = require('fs');
const zlib = require('zlib');
const readline = require('readline');

const ESC = { n: '\n', r: '\r', t: '\t', 0: '\0', Z: '\x1a', b: '\b' };

// Parse a run of "(v,v,...),(v,...)" tuples starting at s[i]. Calls onRow(values[]).
function parseTuples(s, onRow) {
  let i = 0;
  const n = s.length;
  while (i < n) {
    while (i < n && s[i] !== '(') i += 1;
    if (i >= n) return;
    i += 1;
    const row = [];
    for (;;) {
      while (s[i] === ' ') i += 1;
      if (s[i] === "'") {
        i += 1;
        let out = '';
        let start = i;
        for (;;) {
          const c = s[i];
          if (c === '\\') {
            out += s.slice(start, i);
            const nx = s[i + 1];
            out += ESC[nx] !== undefined ? ESC[nx] : nx;
            i += 2;
            start = i;
          } else if (c === "'") {
            if (s[i + 1] === "'") { out += s.slice(start, i + 1); i += 2; start = i; continue; }
            out += s.slice(start, i);
            i += 1;
            break;
          } else if (c === undefined) {
            throw new Error('Unterminated string in dump');
          } else {
            i += 1;
          }
        }
        row.push(out);
      } else {
        let start = i;
        while (i < n && s[i] !== ',' && s[i] !== ')') i += 1;
        const raw = s.slice(start, i).trim();
        row.push(raw === 'NULL' ? null : raw);
      }
      while (s[i] === ' ') i += 1;
      if (s[i] === ',') { i += 1; continue; }
      if (s[i] === ')') { i += 1; break; }
      throw new Error(`Unexpected char ${JSON.stringify(s[i])} at ${i}`);
    }
    onRow(row);
  }
}

async function readTables(file, tables, { filter = {} } = {}) {
  const want = new Set(tables);
  const result = Object.fromEntries(tables.map((t) => [t, []]));
  const columns = {};
  const input = fs.createReadStream(file);
  const stream = file.endsWith('.gz') ? input.pipe(zlib.createGunzip()) : input;
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let createTable = null;
  let insertTable = null;

  for await (const line of rl) {
    if (createTable) {
      const m = line.match(/^\s+`([^`]+)`\s/);
      if (m) columns[createTable].push(m[1]);
      else if (line.startsWith(')')) createTable = null;
      continue;
    }
    if (line.startsWith('CREATE TABLE `')) {
      const t = line.slice(14, line.indexOf('`', 14));
      if (want.has(t)) { createTable = t; columns[t] = []; }
      continue;
    }
    if (line.startsWith('INSERT INTO `')) {
      const t = line.slice(13, line.indexOf('`', 13));
      insertTable = want.has(t) ? t : null;
      const rest = line.slice(line.indexOf('VALUES') + 6);
      if (insertTable && rest.trim()) emit(insertTable, rest);
      if (rest.trimEnd().endsWith(';')) insertTable = null;
      continue;
    }
    if (insertTable) {
      emit(insertTable, line);
      if (line.trimEnd().endsWith(');')) insertTable = null;
    }
  }

  function emit(t, chunk) {
    const cols = columns[t];
    const f = filter[t];
    parseTuples(chunk, (vals) => {
      const obj = {};
      for (let k = 0; k < cols.length; k += 1) obj[cols[k]] = vals[k];
      if (!f || f(obj)) result[t].push(obj);
    });
  }

  return result;
}

module.exports = { readTables, parseTuples };
