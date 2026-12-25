// src/worker.mjs
import { parentPort, workerData } from "node:worker_threads";

// src/structured.mjs
var types = [
  "\u4EBA\u7269",
  "\u5BA2\u6237",
  "\u7EC4\u7EC7",
  "\u9879\u76EE",
  "\u4E8B\u4EF6",
  "\u4E8B\u5B9E",
  "\u7ECF\u9A8C",
  "\u504F\u597D"
];
var schema = `
 CREATE TABLE IF NOT EXISTS records(
 id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,type TEXT NOT NULL,title TEXT NOT NULL,
 body TEXT NOT NULL,fields TEXT NOT NULL,source TEXT NOT NULL,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS record_scope ON records(scope,updated DESC);
 CREATE TABLE IF NOT EXISTS record_grants(
 record INTEGER REFERENCES records ON DELETE CASCADE,plugin TEXT NOT NULL,PRIMARY KEY(record,plugin));
 CREATE TABLE IF NOT EXISTS record_links(
 record INTEGER REFERENCES records ON DELETE CASCADE,target INTEGER REFERENCES records ON DELETE CASCADE,PRIMARY KEY(record,target));
`;
function records({ get, all, run, clean: clean2, tx }) {
  const find = (scope, id) => get("SELECT * FROM records WHERE scope=? AND id=?", scope, id);
  const allowed = (id, plugin) => get("SELECT 1 FROM record_grants WHERE record=? AND plugin=?", id, plugin);
  function view(row, plugin) {
    const links = all("SELECT target FROM record_links WHERE record=?", row.id).map((r) => r.target).filter((id) => !plugin || allowed(id, plugin));
    const grants = plugin ? {} : {
      plugins: all(
        "SELECT plugin FROM record_grants WHERE record=? ORDER BY plugin",
        row.id
      ).map((r) => r.plugin)
    };
    return { ...row, ...grants, fields: JSON.parse(row.fields), links };
  }
  function read(scope, p, plugin) {
    const query = String(p.query || "").slice(0, 1600).normalize("NFKC").toLowerCase().trim();
    const terms = [
      ...new Set(
        query.match(/[a-z0-9_-]{2,}|[\p{Script=Han}]{2,}/gu)?.flatMap(
          (s) => s.length < 3 || /^[a-z0-9_-]/.test(s) ? [s] : Array.from(
            { length: s.length - 1 },
            (_, i) => s.slice(i, i + 2)
          )
        ) || []
      )
    ].slice(0, 120);
    const rows = plugin ? all(
      "SELECT r.* FROM records r JOIN record_grants g ON g.record=r.id WHERE r.scope=? AND g.plugin=? ORDER BY r.updated DESC,r.id DESC",
      scope,
      plugin
    ) : all(
      "SELECT * FROM records WHERE scope=? ORDER BY updated DESC,id DESC",
      scope
    );
    const matches = [];
    for (const row of rows) {
      if (p.id !== void 0 && p.id !== row.id) continue;
      const text = [row.title, row.type, row.body, row.fields].join(" ").normalize("NFKC").toLowerCase();
      const score = !query ? 1 : text.includes(query) ? 1e3 : plugin ? terms.filter((t) => text.includes(t)).length : 0;
      if (score) matches.push({ score, row });
    }
    const offset = !plugin && Number.isSafeInteger(p.offset) && p.offset > 0 ? p.offset : 0;
    return {
      total: matches.length,
      items: matches.sort((a, b) => b.score - a.score).slice(offset, offset + (plugin ? 12 : 50)).map((m) => view(m.row, plugin))
    };
  }
  return (scope, p) => {
    if (scope === "*" || /^wtt-(bot|group)\//.test(scope))
      throw Error("\u8BF7\u9009\u62E9\u5177\u4F53\u5DE5\u4F5C\u533A");
    if (p.action === "recordSearch") return read(scope, p, clean2(p.plugin));
    if (p.action === "records") return read(scope, p);
    if (p.confirmed !== true) throw Error("\u8BF7\u5148\u786E\u8BA4\u672C\u6B21\u64CD\u4F5C");
    return tx(() => {
      const old = p.id == null ? null : find(scope, p.id);
      if ((p.id != null || p.action !== "recordSave") && (!old || old.updated !== p.updated))
        throw Error("\u8D44\u6599\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9");
      const updated = Math.max(Date.now(), (old?.updated || 0) + 1);
      if (p.action === "recordDelete") {
        run("DELETE FROM records WHERE scope=? AND id=?", scope, old.id);
        return { removed: true };
      }
      if (p.action === "recordGrant") {
        const plugin = clean2(p.plugin, 100);
        if (!/^(?:@[\w.-]+\/)?[a-z0-9][a-z0-9._-]*$/.test(plugin) || typeof p.enabled !== "boolean" || plugin === "root")
          throw Error("\u8BF7\u586B\u5199\u6709\u6548\u63D2\u4EF6\u6807\u8BC6");
        run(
          p.enabled ? "INSERT OR IGNORE INTO record_grants VALUES(?,?)" : "DELETE FROM record_grants WHERE record=? AND plugin=?",
          old.id,
          plugin
        );
        run("UPDATE records SET updated=? WHERE id=?", updated, old.id);
        return view(find(scope, old.id));
      }
      if (p.action !== "recordSave" || !types.includes(p.type))
        throw Error("\u8D44\u6599\u7C7B\u578B\u65E0\u6548");
      const fields = p.fields ?? {}, links = p.links ?? [];
      if (typeof fields !== "object" || Array.isArray(fields) || Object.keys(fields).length > 24 || Object.entries(fields).some(
        ([k, v]) => clean2(k, 60) !== k || typeof v !== "string" || v.length > 400
      ))
        throw Error("\u5C5E\u6027\u9700\u4E3A\u952E\u503C\u6587\u672C\uFF0C\u6700\u591A 24 \u9879\uFF0C\u6BCF\u9879 400 \u5B57");
      if (!Array.isArray(links) || links.length > 24 || links.some(
        (id2) => !Number.isSafeInteger(id2) || id2 === old?.id || !find(scope, id2)
      ))
        throw Error("\u5173\u8054\u8D44\u6599\u987B\u5C5E\u4E8E\u540C\u4E00\u5DE5\u4F5C\u533A\uFF0C\u4E0D\u80FD\u5173\u8054\u81EA\u8EAB");
      const values = [
        p.type,
        clean2(p.title),
        clean2(p.body, 4e3),
        JSON.stringify(fields),
        updated
      ];
      let id = old?.id;
      if (old) {
        run(
          "UPDATE records SET type=?,title=?,body=?,fields=?,updated=? WHERE id=?",
          ...values,
          id
        );
        run("DELETE FROM record_links WHERE record=?", id);
        run("DELETE FROM record_grants WHERE record=?", id);
      } else {
        const source = p.origin === "wtt-bot" ? "wtt-bot" : "panel";
        if (source === "wtt-bot") {
          const previous = get(
            "SELECT id FROM records WHERE scope=? AND source='wtt-bot' AND body=?",
            scope,
            values[2]
          );
          if (previous) return { id: previous.id, existing: true };
        }
        id = run(
          "INSERT INTO records(type,title,body,fields,updated,scope,source) VALUES(?,?,?,?,?,?,?)",
          ...values,
          scope,
          source
        ).lastInsertRowid;
      }
      for (const target of new Set(links))
        run("INSERT INTO record_links VALUES(?,?)", id, target);
      return { id, updated };
    });
  };
}

// src/dialogue-notes.mjs
function dialogueNotes({ get, all, run, tx, clean: clean2, sha: sha2, words: words2, noteBucket }) {
  const note = (scope, id) => get("SELECT id,body,updated,origin FROM notes WHERE scope=? AND id=?", scope, id);
  function index2(scope, id, body) {
    run("DELETE FROM note_fts WHERE rowid=?", id);
    run(
      "INSERT INTO note_fts(rowid,bucket,terms) VALUES(?,?,?)",
      id,
      noteBucket(scope),
      words2(body).join(" ")
    );
  }
  function change(scope, source, n, body) {
    const updated = Math.max(Date.now(), (n?.updated || 0) + 1);
    let id = n?.id;
    if (n && body === n.body) return { id, updated: n.updated, kind: "existing" };
    if (body) {
      const same = get("SELECT id,updated FROM notes WHERE scope=? AND body=?", scope, body);
      if (same) {
        if (n) throw Error("\u8BE5\u5185\u5BB9\u5DF2\u6709\u8BB0\u5F55\uFF0C\u672A\u8986\u76D6");
        return { ...same, kind: "existing" };
      }
      if (n)
        run("UPDATE notes SET body=?,updated=? WHERE id=? AND scope=?", body, updated, id, scope);
      else
        id = run(
          "INSERT INTO notes(scope,body,origin,updated) VALUES(?,?,?,?)",
          scope,
          body,
          "wtt-bot",
          updated
        ).lastInsertRowid;
      index2(scope, id, body);
    } else {
      run("DELETE FROM notes WHERE id=? AND scope=?", id, scope);
      run("DELETE FROM note_fts WHERE rowid=?", id);
    }
    const kind = !body ? "forgotten" : n ? "edited" : "added";
    run(
      "INSERT INTO note_events(scope,note,updated,kind,source,previous) VALUES(?,?,?,?,?,?)",
      scope,
      id,
      updated,
      kind,
      source,
      body ? n?.body ?? null : null
    );
    return { id, updated, kind };
  }
  const list = (scope) => all(
    `SELECT n.id,n.body,n.updated,n.origin,e.source,e.kind FROM notes n
      LEFT JOIN note_events e ON e.scope=n.scope AND e.note=n.id AND e.updated=n.updated
      WHERE n.scope=? ORDER BY n.updated DESC,n.id DESC`,
    scope
  );
  const snapshots = /* @__PURE__ */ new Map();
  let version;
  function snapshot(scope, queryTerms) {
    const { local, external } = get(
      "SELECT total_changes() AS local, data_version AS external FROM pragma_data_version"
    );
    if (local !== version?.local || external !== version?.external) {
      snapshots.clear();
      version = { local, external };
    }
    if (snapshots.has(scope)) return snapshots.get(scope);
    const rows = list(scope);
    const terms = /* @__PURE__ */ new Map();
    const bonus = new Uint8Array(rows.length);
    const sizes = new Float64Array(rows.length);
    const cacheable = rows.length <= 1e4 && rows.reduce((sum, row) => sum + row.body.length, 0) <= 4e5;
    let short = true;
    for (const [i, row] of rows.entries()) {
      if (row.body.length > 400) short = false;
      bonus[i] = /身份|我是|风格|偏好|习惯|称呼|职业|喜欢/.test(row.body);
      const tokens2 = new Set(words2(row.body));
      sizes[i] = Math.sqrt(tokens2.size || 1);
      for (const token of tokens2) {
        if (!cacheable && !queryTerms.has(token)) continue;
        let ids = terms.get(token);
        if (!ids) terms.set(token, ids = []);
        ids.push(i);
      }
    }
    const entry = { rows, terms, bonus, sizes, short, recent: /* @__PURE__ */ new Map() };
    if (cacheable && terms.size <= 5e4) {
      if (snapshots.size >= 4) snapshots.delete(snapshots.keys().next().value);
      snapshots.set(scope, entry);
    }
    return entry;
  }
  function recall(scope, query) {
    const queryTerms = new Set(words2(query));
    const { rows, terms, bonus, sizes, short, recent } = snapshot(scope, queryTerms);
    const tokens2 = [...queryTerms].filter((t) => terms.has(t));
    const key = JSON.stringify(tokens2);
    let result = recent.get(key);
    if (!result) {
      const hits = new Uint16Array(rows.length);
      for (const token of tokens2) for (const i of terms.get(token)) hits[i]++;
      const scores = new Float64Array(rows.length);
      const order = [];
      for (let i = 0; i < rows.length; i++) {
        scores[i] = hits[i] * 8 / sizes[i] + bonus[i];
        if (!short) order.push(i);
        else {
          let pos = order.length;
          while (pos && scores[order[pos - 1]] < scores[i]) pos--;
          if (pos < 8) {
            order.splice(pos, 0, i);
            if (order.length > 8) order.pop();
          }
        }
      }
      if (!short) order.sort((a, b) => scores[b] - scores[a]);
      let budget = 3200;
      result = [];
      for (const i of order) {
        if (rows[i].body.length > budget) continue;
        budget -= rows[i].body.length;
        result.push(rows[i]);
        if (result.length === 8) break;
      }
      if (recent.size >= 32) recent.delete(recent.keys().next().value);
      recent.set(key, result);
    }
    return result.map((row) => Object.assign(/* @__PURE__ */ Object.create(null), row));
  }
  function execute(scope, p) {
    if (p.op === "list") return list(scope);
    if (p.op === "recall") return recall(scope, String(p.query || "").slice(0, 1600));
    if (p.op === "history")
      return all(
        "SELECT note AS id,updated,kind,source FROM note_events WHERE scope=? ORDER BY rowid DESC LIMIT 80",
        scope
      );
    const source = clean2(p.source, 240);
    const key = clean2(p.key, 240);
    if (p.op === "receipt") {
      const commit = get("SELECT receipt FROM note_commits WHERE scope=? AND request=?", scope, key);
      if (!commit) return null;
      const refs = JSON.parse(commit.receipt);
      return refs.every((ref) => note(scope, ref.id)?.updated === ref.updated) ? refs : null;
    }
    const digest = sha2(JSON.stringify([p.op, source, p.items]));
    const result = tx(() => {
      const old = get(
        "SELECT digest,receipt FROM note_commits WHERE scope=? AND request=?",
        scope,
        key
      );
      if (old) {
        if (old.digest !== digest) throw Error("\u539F\u8BF7\u6C42\u5DF2\u5904\u7406\uFF0C\u8BF7\u5237\u65B0");
        return JSON.parse(old.receipt);
      }
      if (!Array.isArray(p.items) || !p.items.length || p.items.length > 12)
        throw Error("\u8BB0\u5FC6\u6761\u6570\u65E0\u6548");
      const receipt = p.items.map((item) => {
        if (p.op === "add" || p.op === "apply" && !item.id)
          return change(scope, source, null, clean2(item.body, 1200));
        const n = note(scope, item.id);
        if (!n || n.updated !== item.updated) throw Error("\u8BB0\u5FC6\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u6838\u5BF9");
        if (p.op === "edit" || p.op === "apply")
          return change(scope, source, n, clean2(item.body, 1200));
        if (p.op === "forget") return change(scope, source, n, null);
        if (p.op === "undo") {
          const e = get(
            "SELECT * FROM note_events WHERE scope=? AND note=? AND updated=?",
            scope,
            n.id,
            n.updated
          );
          if (!e || e.source !== source || !["added", "edited"].includes(e.kind))
            throw Error("\u6B64\u66F4\u6539\u5DF2\u65E0\u6CD5\u64A4\u9500");
          return change(scope, source, n, e.previous);
        }
        throw Error("\u65E0\u6548\u8BB0\u5FC6\u64CD\u4F5C");
      });
      run("INSERT INTO note_commits VALUES(?,?,?,?)", scope, key, digest, JSON.stringify(receipt));
      return receipt;
    });
    snapshots.clear();
    for (const ref of result) {
      const current = note(scope, ref.id);
      if (ref.kind === "forgotten" ? current : current?.updated !== ref.updated)
        throw Error("\u8BB0\u5F55\u5DF2\u53D8\u5316\uFF0C\u672A\u91CD\u65B0\u6267\u884C");
    }
    return result;
  }
  return execute;
}

// src/store.mjs
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { join as join2, extname as extname3, basename as basename3, isAbsolute as isAbsolute2 } from "node:path";
import { mkdir, readFile as readFile2, realpath as realpath2 } from "node:fs/promises";
import { writeFileSync, unlinkSync, statSync, realpathSync } from "node:fs";

// src/wiki.mjs
import { readdir, readFile, lstat, realpath } from "node:fs/promises";
import {
  join,
  dirname,
  relative,
  isAbsolute,
  resolve,
  basename,
  extname,
  sep
} from "node:path";
function inside(root, file) {
  const part = relative(root, file);
  return part !== ".." && !part.startsWith(".." + sep) && !isAbsolute(part);
}
async function checked(root, file) {
  const path = resolve(root, file);
  if (!inside(root, path) || await realpath(path) !== path)
    throw Error("\u6765\u6E90\u5DF2\u79FB\u52A8\u6216\u4E3A\u94FE\u63A5");
  const s = await lstat(path);
  if (!s.isFile() || s.size > 20971520) throw Error("\u6587\u4EF6\u4E0D\u53EF\u7528\u6216\u8D85\u8FC7 20 MiB");
  return s;
}
var ignored = /* @__PURE__ */ new Set([
  "node_modules",
  "dist",
  "build",
  "vendor",
  "raw",
  "assets",
  "scripts",
  "reports",
  "__pycache__"
]);
var stampOf = (st) => st.size + ":" + st.mtimeMs + ":" + st.ctimeMs;
async function discover(root, cache = /* @__PURE__ */ new Map()) {
  if (!isAbsolute(root) || root === dirname(root) || await realpath(root) !== root)
    throw Error("\u8BF7\u4F7F\u7528\u771F\u5B9E\u7684\u77E5\u8BC6\u5E93\u76EE\u5F55");
  const found = /* @__PURE__ */ new Set(), aliases = /* @__PURE__ */ new Map(), linked = /* @__PURE__ */ new Set(), missing = /* @__PURE__ */ new Set();
  let count = 0;
  async function walk(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (++count > 5e4) throw Error("\u76EE\u5F55\u8D85\u8FC7\u4E94\u4E07\u9879\uFF0C\u8BF7\u9009\u62E9\u8F83\u5C0F\u7684\u5B50\u76EE\u5F55");
      if (e.name.startsWith(".") || e.isSymbolicLink() || ignored.has(e.name) || /^(?:AGENTS|CLAUDE|log|lint-.*|_module-summary)\.md$/i.test(e.name))
        continue;
      const path = join(dir, e.name);
      if (e.isDirectory()) await walk(path);
      else if (e.isFile() && /\.(?:mdx?|markdown|txt)$/i.test(e.name)) {
        const key = basename(path, extname(path));
        aliases.set(key, aliases.has(key) ? null : path);
        found.add(path);
      }
    }
  }
  await walk(root);
  const entry = [
    "wiki/indexes/index.md",
    "wiki/index.md",
    "indexes/index.md",
    "index.md",
    "INDEX.md"
  ].map((k) => join(root, k)).find((p) => found.has(p));
  if (!entry) throw Error("\u672A\u627E\u5230 index.md\uFF0C\u8BF7\u9009\u62E9 Wiki \u6839\u76EE\u5F55");
  const links = /* @__PURE__ */ new Map();
  function resolveLink(target, file, wiki) {
    let t = target.split(/[|#]/)[0].trim();
    if (!t || isAbsolute(t) || /^\w+:/.test(t)) return;
    try {
      t = decodeURIComponent(t);
    } catch {
      return;
    }
    if (isAbsolute(t) || /^\w+:/.test(t)) return;
    if (!wiki && !/\.(?:mdx?|markdown|txt)$/i.test(t)) return;
    const ref = /\.(?:mdx?|markdown|txt)$/i.test(t) ? t : t + ".md";
    const paths = [
      ...new Set(
        [dirname(file), root, join(root, "wiki")].map((d) => resolve(d, ref)).filter((p) => found.has(p))
      )
    ];
    const hit = paths.length === 1 ? paths[0] : paths.length === 0 && wiki && !/[\\/]/.test(t) ? aliases.get(basename(ref, extname(ref))) : null;
    if (!hit) {
      missing.add(t);
      return;
    }
    if (hit !== file && hit !== entry) {
      linked.add(hit);
      if (file !== entry) {
        if (!links.has(file)) links.set(file, /* @__PURE__ */ new Set());
        links.get(file).add(hit);
      }
    }
  }
  function scan(file, s) {
    for (const m of s.matchAll(
      /\]\(([^)\n]+)\)|\[\[([^\]\n]+)\]\]|(?:→|->)\s*`?([^|\n`]+?\.md)\b/gu
    ))
      resolveLink(m[1] || m[2] || m[3], file, !!m[2]);
  }
  const indexStamp = stampOf(await checked(root, entry));
  scan(entry, await readFile(entry, "utf8"));
  const direct = new Set(linked);
  for (const file of direct) {
    if (!/\.md$/i.test(file)) continue;
    try {
      const st = await checked(root, file);
      const cached = cache.get(relative(root, file));
      if (cached?.stamp === stampOf(st) && cached.direct) {
        for (const key of JSON.parse(cached.links))
          resolveLink(key, file, false);
      } else if (st.size <= 524288) scan(file, await readFile(file, "utf8"));
    } catch {
      missing.add(relative(root, file));
    }
  }
  const indexRel = relative(root, entry);
  const records2 = [];
  for (const file of found) {
    const key = relative(root, file);
    if (file === entry || /(^|[\\/])(indexes|views)[\\/]/i.test(key) || /^index\.md$/i.test(basename(file)))
      continue;
    if (!linked.has(file) && !/^(?:wiki[\\/](?:cases|models|concepts|summaries|materials|notes|kps)|知识点分类库)[\\/]/i.test(
      key
    ))
      continue;
    records2.push({
      key,
      direct: direct.has(file),
      linked: linked.has(file),
      links: [...links.get(file) || []].slice(0, 50).map((t) => relative(root, t))
    });
  }
  return { records: records2, indexRel, indexStamp, missing: [...missing].slice(0, 20) };
}

// src/text.mjs
import { extname as extname2, basename as basename2 } from "node:path";
var zh = new Intl.Segmenter("zh", { granularity: "word" });
var stop = new Set(
  "\u8BF7\u95EE \u9EBB\u70E6 \u53EF\u4EE5 \u9700\u8981 \u4EC0\u4E48 \u600E\u4E48 \u54EA\u4E9B \u5982\u4F55 \u80FD\u5426 \u80FD\u4E0D\u80FD \u4E3A\u4EC0\u4E48 \u591A\u5C11 \u54EA\u4E2A \u54EA\u5BB6 \u4EC0\u4E48\u65F6\u5019 \u54EA\u91CC \u600E\u4E48\u6837 \u80FD\u591F \u5E2E\u6211 \u4ECB\u7ECD \u603B\u7ED3 \u8FD9\u4E2A \u90A3\u4E2A \u6709\u54EA\u4E9B \u6839\u636E \u4EE5\u53CA \u6211\u4EEC \u5927\u5BB6 \u8FD9\u6837 \u4EC0\u4E48\u6837 \u4E00\u4E2A \u4E00\u79CD \u4F7F\u7528 \u627E\u5230 \u6709\u4F55 \u6709\u4EC0\u4E48 \u600E\u4E48\u529E \u6709\u6CA1\u6709 \u5173\u4E8E \u63D0\u4F9B \u53EF\u5426 \u600E\u6837 \u5E2E\u5FD9 \u4E4B\u524D \u4E4B\u540E \u8FD8\u662F \u5177\u4F53 \u7B49\u7B49 \u662F\u4EC0\u4E48 \u8BF4\u660E \u6709\u6CA1\u6709 \u60F3\u770B \u4E00\u4E0B \u51E0\u4E2A \u91CC\u9762 \u54EA\u513F \u53EB\u505A \u53EB\u4EC0 \u505A\u4EC0\u4E48 \u65F6\u5019".split(
    " "
  )
);
var filler = /(?:能不能|什么时候|怎么样|什么样|为什么|有没有|有哪些|是什么|有什么|可不可以|如何|怎么|什么|多少|哪些|几个|什么|哪家|哪个|哪里|帮我|一下|请问|能否|怎样|有何|可否|能做|应该|需要|可以|能不能|[的了呢么吗请])/gu;
var equivalents = [
  ["\u4EBA\u5DE5\u667A\u80FD", "ai"],
  ["\u667A\u80FD\u4F53", "agent"],
  ["\u5927\u8BED\u8A00\u6A21\u578B", "llm", "\u5927\u6A21\u578B"],
  ["\u68C0\u7D22\u589E\u5F3A\u751F\u6210", "rag"],
  ["\u6280\u80FD", "skill"],
  ["\u63D0\u793A\u8BCD", "prompt"],
  ["\u5DE5\u4F5C\u6D41", "workflow"],
  ["\u77E5\u8BC6\u5E93", "wiki"],
  ["\u8F6F\u4EF6\u5F00\u53D1", "\u8F6F\u4EF6\u5DE5\u7A0B", "sdlc"],
  ["\u7F16\u7A0B\u4EBA\u5458", "\u7A0B\u5E8F\u5458", "\u5F00\u53D1\u8005"],
  ["\u6F14\u793A\u6587\u7A3F", "\u5E7B\u706F\u7247", "ppt"],
  ["\u539F\u751F", "native"],
  ["\u8F85\u52A9", "assisted"],
  ["\u5E94\u7528", "\u843D\u5730"],
  ["\u98CE\u63A7", "\u98CE\u9669\u63A7\u5236", "\u98CE\u9669\u7BA1\u7406"],
  ["\u5EFA\u884C", "\u5EFA\u8BBE\u94F6\u884C"],
  ["\u5DE5\u884C", "\u5DE5\u5546\u94F6\u884C"],
  ["\u4E2D\u884C", "\u4E2D\u56FD\u94F6\u884C"],
  ["\u519C\u884C", "\u519C\u4E1A\u94F6\u884C"],
  ["\u62DB\u884C", "\u62DB\u5546\u94F6\u884C"],
  ["\u6388\u6743", "\u59D4\u6D3E", "\u5206\u914D"],
  ["\u89C6\u9891", "\u5F71\u7247", "\u77ED\u7247"],
  ["\u9500\u552E", "\u8425\u9500"],
  ["\u5458\u5DE5", "\u804C\u5458"],
  ["\u8BC4\u4F30", "\u8BC4\u4EF7", "\u8003\u91CF"],
  ["\u6548\u7387", "\u6548\u80FD"],
  ["\u6210\u679C", "\u4EA7\u51FA"],
  ["\u534A\u5C0F\u65F6", "30\u5206\u949F"]
];
function tokens(text) {
  const out = [];
  for (const { segment, isWordLike } of zh.segment(text)) {
    if (isWordLike && !stop.has(segment) && (segment.length > 1 || /^[a-z0-9]$/.test(segment)))
      out.push(segment);
  }
  return out;
}
function pairs(text) {
  const out = [];
  for (const m of text.matchAll(/[\p{Script=Han}]{2,}/gu)) {
    for (let i = 1; i < m[0].length; i++) out.push(m[0].slice(i - 1, i + 1));
  }
  return out;
}
var normalized = (s) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
function words(text) {
  const s = text.normalize("NFKC").toLowerCase();
  return [...tokens(s), ...pairs(s)];
}
function question(q) {
  const raw = q.normalize("NFKC").toLowerCase();
  const identifiers = raw.match(/(?=[\w-]*\d)[a-z][a-z0-9_\-]{4,}|\d{5,}/g) || [];
  const stripped = raw.replace(filler, " ");
  const primary = [...new Set(tokens(stripped))].slice(0, 16);
  const terms = [
    .../* @__PURE__ */ new Set([...primary, ...pairs(stripped).filter((w) => !stop.has(w))])
  ].slice(0, 32);
  const extras = /* @__PURE__ */ new Set();
  for (const group of equivalents)
    if (group.some(
      (t) => /^[a-z]/.test(t) ? primary.includes(t) : raw.includes(t)
    )) {
      for (const term of group) if (!raw.includes(term)) extras.add(term);
    }
  const expanded = [...extras].slice(0, 12);
  const quote = (v) => '"' + v.replaceAll('"', '""') + '"';
  const items = [.../* @__PURE__ */ new Set([...terms, ...expanded.flatMap(words)])].slice(
    0,
    44
  );
  const match = identifiers.length ? identifiers.map((t) => quote(t.replace(/[_-]/g, " "))).join(" AND ") : items.map(quote).join(" OR ");
  const strong = identifiers.length ? match : primary.map(quote).join(" AND ");
  return {
    terms,
    primary: new Set(primary),
    expanded,
    identifiers,
    match,
    strong
  };
}
function pageText(items) {
  const lines = [];
  let line = [];
  function flush() {
    if (!line.length) return;
    if (line.every(
      (t) => t.dir !== "rtl" && t.dir !== "ttb" && Math.abs(t.transform[1]) < 0.05
    )) {
      line.sort((a, b) => a.transform[4] - b.transform[4]);
      let end = null;
      lines.push(
        line.map((t) => {
          const gap = end === null ? 0 : t.transform[4] - end;
          end = t.transform[4] + t.width;
          return (gap > Math.max(0.8, t.height * 0.18) ? " " : "") + t.str;
        }).join("")
      );
    } else lines.push(line.map((t) => t.str).join(""));
    line = [];
  }
  for (const item of items) {
    if (!item.str?.trim()) continue;
    if (line.length && Math.abs(line[0].transform[5] - item.transform[5]) > Math.max(1, Math.min(line[0].height, item.height) * 0.25))
      flush();
    line.push(item);
  }
  flush();
  return lines.join("\n");
}
var isOffice = (name) => /\.(?:docx?|xlsx?|pptx?)$/i.test(name);
async function parseFile(name, b) {
  if (!b.length || b.length > 20 * 1024 * 1024)
    throw Error("\u6587\u4EF6\u4E3A\u7A7A\u6216\u8D85\u8FC7 20 MiB");
  const ext = extname2(name).toLowerCase();
  let pages;
  if (ext === ".pdf") {
    const { getDocumentProxy } = await import("unpdf");
    const doc = await getDocumentProxy(new Uint8Array(b), {
      isEvalSupported: false
    });
    try {
      if (doc.numPages > 300) throw Error("PDF \u8D85\u8FC7 300 \u9875");
      pages = [];
      let bytes = 0;
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const { items } = await page.getTextContent();
        const text = pageText(items);
        bytes += Buffer.byteLength(text);
        if (bytes > 4194304) throw Error("\u63D0\u53D6\u6587\u672C\u8D85\u8FC7 4 MiB");
        pages.push(text);
        page.cleanup();
      }
    } finally {
      await doc.loadingTask.destroy();
    }
    if (!pages.some((p) => p.trim())) throw Error("\u672A\u63D0\u53D6\u5230\u6587\u5B57\uFF0C\u8BF7\u5148 OCR");
  } else {
    if (![".md", ".markdown", ".txt", ".mdx"].includes(ext))
      throw Error("\u8BF7\u9009\u62E9 Markdown\u3001TXT \u6216\u6587\u672C PDF");
    pages = [
      new TextDecoder("utf8", { fatal: true }).decode(b).replace(/\r\n?/g, "\n")
    ];
  }
  const source = pages.join("\n");
  if (!source.trim() || source.includes("\0") || Buffer.byteLength(source) > 4194304)
    throw Error("\u6587\u672C\u4E3A\u7A7A\u3001\u542B\u4E8C\u8FDB\u5236\u6216\u8D85\u8FC7 4 MiB");
  const yaml = ext === ".txt" || ext === ".pdf" ? "" : source.match(/^---\n[\s\S]{0,16384}?\n---(?:\n|$)/)?.[0] || "";
  const title = (yaml.match(
    /^(?:title|model|case_name|kp_name|note_name|concept_name|material_name):\s*([^\n]+)/m
  )?.[1]?.trim().replace(/^['"]|['"]$/g, "") || source.match(/^#\s+(.+)$/m)?.[1] || basename2(name, extname2(name))).slice(0, 160);
  const chunks = [];
  let heading = "";
  for (const [pi, page] of pages.entries()) {
    let flush = function() {
      const body = buf.join("\n"), pos = start + 1, end = start + buf.length;
      if (body.trim())
        for (let i = 0; i < body.length; i += 760) {
          const part = body.slice(i, i + 900);
          if (part.trim())
            chunks.push({
              page: ext === ".pdf" ? pi + 1 : null,
              start: pos,
              end,
              heading,
              text: part
            });
          if (chunks.length > 4e3) throw Error("\u7247\u6BB5\u8D85\u8FC7 4000 \u6761");
          if (i + 900 >= body.length) break;
        }
      buf = [];
    };
    const lines = page.split("\n");
    let start = 0, buf = [];
    for (let i = yaml ? yaml.split("\n").length - 1 : 0; i < lines.length; i++) {
      const line = lines[i], h = line.match(/^#{1,6}\s+(.+)/);
      if (h || buf.length >= 40 || buf.join("\n").length + line.length > 1350)
        flush();
      if (h) heading = h[1].slice(0, 150);
      if (!buf.length) start = i;
      buf.push(line);
    }
    flush();
  }
  if (!chunks.length) throw Error("\u6CA1\u6709\u6B63\u6587");
  return { title, chunks, meta: yaml.slice(0, 1500), source };
}

// src/store.mjs
var sha = (b) => createHash("sha256").update(b).digest("hex");
function clean(value, n = 100) {
  if (typeof value !== "string" || !value.trim() || value.length > n || value.includes("\0"))
    throw Error("\u8BF7\u586B\u5199\u6709\u6548\u5185\u5BB9\uFF0C\u6700\u591A " + n + " \u5B57\u7B26");
  return value.trim();
}
function index(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw Error("\u65E0\u6548\u5E93\u7F16\u53F7");
  return "idx" + id;
}
function openStore(home, reader = false) {
  const db = new DatabaseSync(join2(home, "knowledge.sqlite"), {
    readOnly: reader
  });
  db.exec("PRAGMA busy_timeout=2000;PRAGMA foreign_keys=ON;");
  if (db.prepare("PRAGMA user_version").get().user_version > 3)
    throw Error("\u77E5\u8BC6\u5E93\u7248\u672C\u8F83\u65B0\uFF0C\u8BF7\u5148\u66F4\u65B0\u63D2\u4EF6");
  if (!reader)
    db.exec(`
 PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 ${schema}
 CREATE TABLE IF NOT EXISTS libraries(id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,name TEXT NOT NULL,root TEXT,enabled INTEGER DEFAULT 1,summary TEXT DEFAULT '{}',updated INTEGER DEFAULT 0,UNIQUE(scope,name));
 CREATE TABLE IF NOT EXISTS docs(id INTEGER PRIMARY KEY,lib INTEGER REFERENCES libraries ON DELETE CASCADE,path TEXT NOT NULL,title TEXT,hash TEXT,stamp TEXT,blob TEXT,links TEXT,direct INTEGER,linked INTEGER,UNIQUE(lib,path));
 CREATE TABLE IF NOT EXISTS passages(id INTEGER PRIMARY KEY,doc INTEGER REFERENCES docs ON DELETE CASCADE,heading TEXT,body TEXT,page INTEGER,first INTEGER,last INTEGER);
 CREATE INDEX IF NOT EXISTS byDoc ON passages(doc);
 CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,body TEXT NOT NULL,origin TEXT DEFAULT 'panel',updated INTEGER NOT NULL,UNIQUE(scope,body));
 CREATE TABLE IF NOT EXISTS note_events(scope TEXT NOT NULL,note INTEGER NOT NULL,updated INTEGER NOT NULL,kind TEXT NOT NULL,source TEXT NOT NULL,previous TEXT,PRIMARY KEY(scope,note,updated));
 CREATE TABLE IF NOT EXISTS note_commits(scope TEXT NOT NULL,request TEXT NOT NULL,digest TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(scope,request));
 CREATE TRIGGER IF NOT EXISTS erase_note_history AFTER DELETE ON notes BEGIN
   UPDATE note_events SET previous=NULL WHERE scope=OLD.scope AND note=OLD.id;
 END;
 CREATE TABLE IF NOT EXISTS office_text(doc INTEGER PRIMARY KEY REFERENCES docs ON DELETE CASCADE,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS file_queue(lib INTEGER NOT NULL,blob TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS shares(lib INTEGER REFERENCES libraries ON DELETE CASCADE,target TEXT NOT NULL,PRIMARY KEY(lib,target));
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value INTEGER);
 INSERT OR IGNORE INTO settings VALUES('auto',0);
 CREATE INDEX IF NOT EXISTS note_event_scope ON note_events(scope);
 CREATE INDEX IF NOT EXISTS note_order ON notes(scope,updated DESC,id DESC);
 CREATE INDEX IF NOT EXISTS shared_to ON shares(target,lib);
 `);
  const get = (sql, ...v) => db.prepare(sql).get(...v);
  const all = (sql, ...v) => db.prepare(sql).all(...v);
  const run = (sql, ...v) => db.prepare(sql).run(...v);
  function tx(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const v = fn();
      db.exec("COMMIT");
      return v;
    } finally {
      if (db.isTransaction) db.exec("ROLLBACK");
    }
  }
  const noteBucket = (scope) => "s" + sha(scope).slice(0, 24);
  if (!reader && get("PRAGMA user_version").user_version < 3) {
    tx(() => {
      if (get("PRAGMA user_version").user_version >= 3) return;
      db.exec(
        "DROP TABLE IF EXISTS note_fts; CREATE VIRTUAL TABLE note_fts USING fts5(bucket,terms,content='',contentless_delete=1)"
      );
      const insert = db.prepare(
        "INSERT INTO note_fts(rowid,bucket,terms) VALUES (?,?,?)"
      );
      for (const row of db.prepare("SELECT id,body,scope FROM notes").iterate())
        insert.run(row.id, noteBucket(row.scope), words(row.body).join(" "));
      db.exec("PRAGMA user_version=3");
    });
  }
  const lib = (scope, id) => {
    const l = get("SELECT * FROM libraries WHERE scope=? AND id=?", scope, id);
    if (!l) throw Error("\u672A\u627E\u5230\u6B64\u8303\u56F4\u5185\u7684\u77E5\u8BC6\u5E93");
    return l;
  };
  const readable = (scope, id) => {
    const l = get(
      "SELECT * FROM libraries WHERE id=? AND (scope=? OR (enabled=1 AND EXISTS(SELECT 1 FROM shares WHERE lib=? AND target=?)))",
      id,
      scope,
      id,
      scope
    );
    if (!l) throw Error("\u672A\u627E\u5230\u6B64\u8303\u56F4\u5185\u7684\u77E5\u8BC6\u5E93");
    return l;
  };
  function dropDoc(l, id) {
    run(
      "INSERT OR IGNORE INTO file_queue SELECT lib,blob FROM docs WHERE lib=? AND id=? AND blob IS NOT NULL",
      l.id,
      id
    );
    run(
      "DELETE FROM " + index(l.id) + " WHERE rowid IN (SELECT id FROM passages WHERE doc=?)",
      id
    );
    run("DELETE FROM docs WHERE id=? AND lib=?", id, l.id);
  }
  function put(l, key, parsed, hash, stamp, blob, info) {
    const old = get("SELECT id FROM docs WHERE lib=? AND path=?", l.id, key);
    if (old) dropDoc(l, old.id);
    const doc = run(
      "INSERT INTO docs(lib,path,title,hash,stamp,blob,links,direct,linked) VALUES (?,?,?,?,?,?,?,?,?)",
      l.id,
      key,
      parsed.title,
      hash,
      stamp,
      blob,
      JSON.stringify(info.links),
      Number(!!info.direct),
      Number(info.linked)
    ).lastInsertRowid;
    if (isOffice(key))
      run("INSERT INTO office_text(doc,body) VALUES (?,?)", doc, parsed.source);
    const add = db.prepare(
      "INSERT INTO passages(doc,heading,body,page,first,last) VALUES(?,?,?,?,?,?)"
    );
    const fts = db.prepare(
      "INSERT INTO " + index(l.id) + "(rowid,terms) VALUES (?,?)"
    );
    const prefix = parsed.title + " " + basename3(key, extname3(key)) + " " + parsed.meta;
    const titleTerms = words(prefix).join(" ");
    for (const c of parsed.chunks) {
      const id = add.run(
        doc,
        c.heading,
        c.text,
        c.page,
        c.start,
        c.end
      ).lastInsertRowid;
      fts.run(id, titleTerms + " " + words(c.heading + " " + c.text).join(" "));
    }
  }
  async function sync(l, force = false) {
    if (!l.root) throw Error("\u4EC5\u5728\u8FDE\u63A5\u7684 Wiki \u4E2D\u540C\u6B65");
    const old = new Map(
      all(
        "SELECT id,path,hash,stamp,links,direct,linked FROM docs WHERE lib=?",
        l.id
      ).map((r) => [r.path, r])
    );
    const { records: records2, indexRel, missing, indexStamp } = await discover(
      l.root,
      force ? /* @__PURE__ */ new Map() : old
    );
    const errors = [];
    let changed = 0;
    for (const info of records2) {
      const key = info.key, prev = old.get(key);
      try {
        const st = await checked(l.root, key), stamp = stampOf(st);
        if (!force && prev?.stamp === stamp) {
          if (prev.direct !== Number(info.direct) || prev.linked !== Number(info.linked) || prev.links !== JSON.stringify(info.links))
            run(
              "UPDATE docs SET linked=?,direct=?,links=? WHERE id=?",
              Number(info.linked),
              Number(info.direct),
              JSON.stringify(info.links),
              prev.id
            );
          old.delete(key);
          continue;
        }
        const b = await readFile2(join2(l.root, key)), hash = sha(b);
        if (prev?.hash === hash)
          run(
            "UPDATE docs SET linked=?,direct=?,links=?,stamp=? WHERE id=?",
            Number(info.linked),
            Number(info.direct),
            JSON.stringify(info.links),
            stamp,
            prev.id
          );
        else {
          const parsed = await parseFile(key, b);
          tx(() => put(l, key, parsed, hash, stamp, null, info));
          changed++;
        }
        old.delete(key);
      } catch (e) {
        errors.push(key + " \xB7 " + e.message);
      }
    }
    const summary = {
      indexRel,
      indexStamp,
      missing,
      errors: errors.slice(0, 20),
      failed: errors.length,
      changed,
      removed: old.size
    };
    tx(() => {
      for (const doc of old.values()) dropDoc(l, doc.id);
      run(
        "UPDATE libraries SET summary=?,updated=? WHERE id=?",
        JSON.stringify(summary),
        Date.now(),
        l.id
      );
    });
    return summary;
  }
  async function recover() {
    for (const row of all("SELECT * FROM file_queue"))
      await discard({ id: row.lib }, row.blob);
    for (const l of all(
      "SELECT * FROM libraries WHERE updated=0 AND root IS NOT NULL AND enabled=1"
    )) {
      try {
        await sync(l);
      } catch (e) {
        run(
          "UPDATE libraries SET summary=? WHERE id=?",
          JSON.stringify({ failed: 1, errors: [e.message] }),
          l.id
        );
      }
    }
  }
  async function relocate(l, value) {
    if (!l.root) throw Error("\u4EC5\u53EF\u91CD\u65B0\u5B9A\u4F4D Wiki");
    const path = clean(value, 2048);
    if (!isAbsolute2(path)) throw Error("\u8BF7\u8F93\u5165\u7EDD\u5BF9\u8DEF\u5F84");
    const root = await realpath2(path);
    if (get(
      "SELECT id FROM libraries WHERE scope=? AND root=? AND id<>?",
      l.scope,
      root,
      l.id
    ))
      throw Error("\u8BE5\u76EE\u5F55\u5DF2\u7ECF\u8FDE\u63A5");
    const { records: records2, indexRel, indexStamp, missing } = await discover(root);
    const previous = all("SELECT path,hash FROM docs WHERE lib=?", l.id);
    const byKey = new Map(records2.map((r) => [r.key, r]));
    const mismatch = () => Error("\u76EE\u5F55\u5185\u5BB9\u4E0E\u539F\u5E93\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u68C0\u67E5\u4F4D\u7F6E\u6216\u4F5C\u4E3A\u65B0\u5E93\u8FDE\u63A5");
    if (previous.length !== records2.length || !previous.length) throw mismatch();
    for (const row of previous) {
      const info = byKey.get(row.path);
      if (!info) throw mismatch();
      info.stamp = stampOf(await checked(root, row.path));
      if (sha(await readFile2(join2(root, row.path))) !== row.hash)
        throw mismatch();
    }
    if (stampOf(await checked(root, indexRel)) !== indexStamp) throw mismatch();
    tx(() => {
      const latest = lib(l.scope, l.id);
      if (latest.updated !== l.updated || latest.root !== l.root)
        throw mismatch();
      const update = db.prepare(
        "UPDATE docs SET stamp=?,direct=?,linked=?,links=? WHERE lib=? AND path=?"
      );
      for (const r of records2)
        update.run(
          r.stamp,
          Number(r.direct),
          Number(r.linked),
          JSON.stringify(r.links),
          l.id,
          r.key
        );
      run(
        "UPDATE libraries SET root=?,updated=?,summary=? WHERE id=?",
        root,
        Date.now(),
        JSON.stringify({ indexRel, indexStamp, missing }),
        l.id
      );
    });
    return { moved: records2.length };
  }
  async function discard(l, blob) {
    if (!/^[0-9a-f-]{36}\.[a-z]+$/.test(blob)) throw Error("\u65E0\u6548\u7684\u526F\u672C\u7F16\u53F7");
    tx(() => {
      if (!get("SELECT 1 FROM file_queue WHERE lib=? AND blob=?", l.id, blob))
        return;
      try {
        const dir = join2(home, "raw", String(l.id));
        if (realpathSync(dir) !== dir) throw Error("\u539F\u4EF6\u76EE\u5F55\u542B\u7B26\u53F7\u94FE\u63A5");
        unlinkSync(join2(dir, blob));
      } catch (e) {
        if (e.code !== "ENOENT")
          throw Error(
            "\u7D22\u5F15\u5DF2\u66F4\u65B0\uFF0C\u539F\u4EF6\u526F\u672C\u6E05\u7406\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 raw/" + l.id + "/" + blob
          );
      }
      run("DELETE FROM file_queue WHERE lib=? AND blob=?", l.id, blob);
    });
  }
  async function upload(l, p) {
    if (l.root) throw Error("\u5DF2\u8FDE\u63A5\u7684 Wiki \u53EA\u8BFB");
    const key = clean(p.filename, 220);
    if (key !== basename3(key) || /[\\/:]/.test(key) || key.startsWith("."))
      throw Error("\u65E0\u6548\u6587\u4EF6\u540D");
    if (typeof p.content !== "string" || p.content.length > 28e6)
      throw Error("\u6587\u4EF6\u8FC7\u5927");
    const b = Buffer.from(p.content, "base64"), hash = sha(b);
    const prev = get("SELECT * FROM docs WHERE lib=? AND path=?", l.id, key);
    if (prev?.hash === hash && await valid(l, prev))
      return { unchanged: true };
    if (prev && p.replace !== prev.hash)
      throw Error("\u540C\u540D\u8D44\u6599\u5DF2\u5B58\u5728\uFF0C\u8BF7\u6838\u5BF9\u540E\u91CD\u65B0\u5BFC\u5165");
    let parsed;
    if (isOffice(key)) {
      if (!(p.converted instanceof Uint8Array))
        throw Error("Office \u8F6C\u6362\u672A\u5B8C\u6210\uFF0C\u8BF7\u5148\u5BFC\u51FA\u4E3A\u6587\u672C PDF");
      parsed = await parseFile(
        basename3(key, extname3(key)) + ".pdf",
        p.converted
      );
    } else parsed = await parseFile(key, b);
    const blob = randomUUID() + extname3(key).toLowerCase();
    const base = join2(home, "raw");
    const dir = join2(base, String(l.id));
    for (const folder of [base, dir]) {
      await mkdir(folder, { recursive: true, mode: 448 });
      if (await realpath2(folder) !== folder) throw Error("\u539F\u4EF6\u76EE\u5F55\u542B\u7B26\u53F7\u94FE\u63A5");
    }
    const dest = join2(dir, blob);
    run("INSERT INTO file_queue(lib,blob) VALUES(?,?)", l.id, blob);
    try {
      tx(() => {
        if (!get("SELECT 1 FROM file_queue WHERE blob=?", blob))
          throw Error("\u5BFC\u5165\u53D1\u751F\u51B2\u7A81\uFF0C\u8BF7\u91CD\u8BD5");
        if (get("SELECT hash FROM docs WHERE lib=? AND path=?", l.id, key)?.hash !== prev?.hash)
          throw Error("\u540C\u540D\u8D44\u6599\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0");
        writeFileSync(dest, b, { flag: "wx", mode: 384, flush: true });
        put(l, key, parsed, hash, stampOf(statSync(dest)), blob, {
          linked: true,
          links: []
        });
        run("DELETE FROM file_queue WHERE blob=?", blob);
        run("UPDATE libraries SET updated=? WHERE id=?", Date.now(), l.id);
      });
    } catch (e) {
      await discard(l, blob);
      throw e;
    }
    if (prev?.blob) await discard(l, prev.blob);
    return { title: parsed.title };
  }
  async function current(l) {
    if (!l.root) return true;
    try {
      const { indexRel, indexStamp } = JSON.parse(l.summary);
      return indexRel && stampOf(await checked(l.root, indexRel)) === indexStamp;
    } catch {
      return false;
    }
  }
  async function valid(l, d) {
    if (!l.root) {
      try {
        if (!d.blob) return false;
        const path = join2("raw", String(l.id), d.blob);
        const stamp = stampOf(await checked(home, path));
        return d.stamp === stamp || sha(await readFile2(join2(home, path))) === d.hash;
      } catch {
        return false;
      }
    }
    try {
      const st = await checked(l.root, d.path);
      return stampOf(st) === d.stamp;
    } catch {
      return false;
    }
  }
  async function snapshot(scope, offset, catalog = false) {
    const rows = all(
      "SELECT l.*,(SELECT count(*) FROM docs d WHERE d.lib=l.id) count FROM libraries l WHERE scope=? OR (enabled=1 AND EXISTS(SELECT 1 FROM shares s WHERE s.lib=l.id AND s.target=?)) ORDER BY id DESC",
      scope,
      scope
    );
    const libraries = [];
    for (const l of rows) {
      const shared = l.scope !== scope;
      const offline = !await current(l);
      if (catalog) {
        const { id, name, count, enabled } = l;
        libraries.push({ id, name, count, enabled, scope: l.scope, shared, offline });
        continue;
      }
      const recipients = shared ? [] : all(
        "SELECT target FROM shares WHERE lib=? ORDER BY target",
        l.id
      ).map((r) => r.target);
      libraries.push({
        ...l,
        shared,
        offline,
        recipients,
        root: shared && l.root ? "\u53EA\u8BFB Wiki" : l.root,
        summary: shared ? {} : JSON.parse(l.summary)
      });
    }
    if (catalog) return { libraries };
    const noteCount = get("SELECT count(*) n FROM notes WHERE scope=?", scope).n;
    const noteOffset = Math.max(
      0,
      Math.min(
        Math.floor((noteCount - 1) / 100) * 100,
        Number.isSafeInteger(offset) ? offset : 0
      )
    );
    return {
      libraries,
      noteCount,
      noteOffset,
      capture: !!get(
        "SELECT value FROM settings WHERE key=?",
        "capture/" + scope
      )?.value,
      notes: all(
        "SELECT * FROM notes WHERE scope=? ORDER BY updated DESC,id DESC LIMIT 100 OFFSET ?",
        scope,
        noteOffset
      ),
      auto: !!get("SELECT value FROM settings WHERE key='auto'").value
    };
  }
  let interrupted;
  function checkpoint() {
    if (interrupted?.cancel && Atomics.load(interrupted.cancel, 0) || interrupted?.until && Date.now() >= interrupted.until)
      throw Error("\u67E5\u8BE2\u5DF2\u53D6\u6D88\u6216\u8D85\u65F6");
    return 1;
  }
  db.function("kb_check", checkpoint);
  async function search(scope, p) {
    const q = clean(p.q, 2e3), query = normalized(q);
    const { terms, primary, expanded, identifiers, match, strong } = question(q);
    if (p.auto && !get("SELECT value FROM settings WHERE key='auto'").value)
      return { hits: [], notes: [] };
    const ids = identifiers.map(
      (id) => new RegExp("(?<![a-z0-9])" + id + "(?![a-z0-9])", "i")
    );
    const correctIds = (text) => ids.every((id) => id.test(text.normalize("NFKC")));
    const scopes = p.combined ? [scope, "*"] : [scope, scope];
    const libs = p.notesOnly ? [] : all(
      "SELECT * FROM libraries WHERE (scope IN (?,?) OR EXISTS (SELECT 1 FROM shares s WHERE s.lib=libraries.id AND s.target=?)) AND enabled=1 AND (? IS NULL OR id=?) ORDER BY scope=? DESC,updated DESC",
      ...scopes,
      scope,
      p.lib ?? null,
      p.lib ?? null,
      scope
    );
    const byNote = /* @__PURE__ */ new Map();
    if (!p.lib)
      for (const target of new Set(scopes)) {
        checkpoint();
        for (const expr of /* @__PURE__ */ new Set([strong, match])) {
          if (!expr) continue;
          const rows = all(
            `WITH candidates AS MATERIALIZED (
          SELECT rowid AS id FROM note_fts WHERE note_fts MATCH ? ORDER BY rowid DESC LIMIT 96
        ) SELECT n.* FROM candidates c JOIN notes n ON n.id=c.id WHERE n.scope=?`,
            "bucket : " + noteBucket(target) + " AND terms : (" + expr + ")",
            target
          );
          for (const n of rows) byNote.set(n.id, n);
        }
        if (!match && !p.auto)
          for (const n of all(
            "SELECT * FROM notes WHERE scope=? AND instr(lower(body),?) ORDER BY updated DESC LIMIT 96",
            target,
            query
          ))
            byNote.set(n.id, n);
      }
    const candidates = [...byNote.values()];
    const notes = candidates.map((n) => {
      const text = normalized(n.body);
      return {
        ...n,
        score: terms.filter((t) => text.includes(t)).length,
        exact: text.includes(query)
      };
    }).filter(
      (n) => correctIds(n.body) && (n.exact || n.score > 0 && (!p.auto || n.score >= Math.min(2, terms.length)))
    ).sort(
      (a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score || Number(b.scope === scope) - Number(a.scope === scope) || b.updated - a.updated
    ).slice(0, p.auto ? 3 : 12);
    const hits = [];
    if (match)
      for (const l of libs) {
        checkpoint();
        if (!await current(l)) continue;
        const ft = index(l.id);
        const rows = all(
          `WITH top AS MATERIALIZED (
        SELECT rowid AS id, bm25(${ft}) AS rankScore FROM ${ft}
        WHERE ${ft} MATCH ? AND CASE WHEN rowid % 64 = 0 THEN kb_check() ELSE 1 END
        ORDER BY rankScore LIMIT 96)
        SELECT p.doc,p.heading,p.body,p.page,p.first,p.last,d.path,d.stamp,d.hash,d.title,d.linked,d.links,d.blob
        FROM top JOIN passages p ON p.id=top.id JOIN docs d ON d.id=p.doc
        WHERE d.lib=? ORDER BY top.rankScore`,
          match,
          l.id
        );
        const best = /* @__PURE__ */ new Map();
        for (const [i, row] of rows.entries()) {
          const raw = row.title + " " + row.heading + " " + row.body + " " + row.path;
          if (!correctIds(raw)) continue;
          const text = normalized(raw), title = normalized(row.title);
          const label = title + " " + normalized(basename3(row.path, extname3(row.path)));
          const named = title.length >= 2 && query.includes(title);
          const exact = text.includes(query);
          let count = 0, score = 0;
          for (const t of terms) {
            if (!text.includes(t)) continue;
            count++;
            const weight = (primary.has(t) ? 1 : 0.6) * (t.length >= 3 ? 1.4 : 1) * (t === "ai" ? 0.4 : 1);
            score += weight * (label.includes(t) ? 2.4 : 1);
          }
          for (const t of expanded)
            if (text.includes(t)) score += label.includes(t) ? 1.35 : 0.55;
          if (!exact && !named && !ids.length && (count === 0 && score < 1 || p.auto && (count < Math.min(3, Math.ceil(terms.length * 0.35)) || score < 1.3)))
            continue;
          score += (named ? 10 : 0) + (exact ? 6 : 0) + 3 / (1 + i * 0.15);
          if (best.has(row.doc) && best.get(row.doc).score >= score) continue;
          best.set(row.doc, { ...row, lib: l.id, library: l.name, score });
        }
        let selected = 0;
        for (const row of [...best.values()].sort(
          (a, b) => b.score - a.score
        )) {
          checkpoint();
          if (!await valid(l, row)) continue;
          const { blob, stamp, ...result } = row;
          hits.push({ ...result, links: JSON.parse(row.links) });
          if (++selected === 10) break;
        }
      }
    checkpoint();
    if (p.auto && !get("SELECT value FROM settings WHERE key='auto'").value)
      return { hits: [], notes: [] };
    const visible = db.prepare(
      "SELECT 1 FROM docs d JOIN libraries l ON d.lib=l.id WHERE d.id=? AND d.hash=? AND d.lib=? AND l.enabled=1 AND (l.scope IN (?,?) OR EXISTS (SELECT 1 FROM shares WHERE lib=l.id AND target=?))"
    );
    const noteVisible = db.prepare(
      "SELECT 1 FROM notes WHERE id=? AND scope IN (?,?) AND body=?"
    );
    return {
      hits: hits.sort((a, b) => b.score - a.score).filter((h) => visible.get(h.doc, h.hash, h.lib, ...scopes, scope)).slice(0, p.auto ? 4 : 20),
      notes: notes.filter((n) => noteVisible.get(n.id, ...scopes, n.body))
    };
  }
  const record = records({ get, all, run, tx, clean });
  const dialogue = dialogueNotes({ get, all, run, tx, clean, sha, words, noteBucket });
  async function execute(p) {
    const scope = clean(p.scope, 512);
    switch (p.action) {
      case "records":
      case "recordSearch":
      case "recordSave":
      case "recordGrant":
      case "recordDelete":
        return record(scope, p);
      case "dialogue":
        return dialogue(scope, p);
      case "catalog":
        return snapshot(scope, 0, true);
      case "status":
        return snapshot(scope, p.noteOffset);
      case "search":
        interrupted = p;
        try {
          return await search(scope, p);
        } finally {
          interrupted = void 0;
        }
      case "watch":
        return all("SELECT * FROM libraries WHERE enabled AND root IS NOT NULL");
      case "create": {
        const name = clean(p.name), root = p.root ? await realpath2(clean(p.root, 2048)) : null;
        if (root && !isAbsolute2(p.root.trim())) throw Error("\u8BF7\u8F93\u5165\u7EDD\u5BF9\u8DEF\u5F84");
        if (get("SELECT id FROM libraries WHERE scope=? AND name=?", scope, name))
          throw Error("\u6B64\u8303\u56F4\u5185\u5DF2\u6709\u540C\u540D\u77E5\u8BC6\u5E93");
        if (root && get("SELECT id FROM libraries WHERE scope=? AND root=?", scope, root))
          throw Error("\u8BE5\u76EE\u5F55\u5DF2\u7ECF\u8FDE\u63A5");
        const id = tx(() => {
          const key = run(
            "INSERT INTO libraries(scope,name,root) VALUES(?,?,?)",
            scope,
            name,
            root
          ).lastInsertRowid;
          db.exec(
            "CREATE VIRTUAL TABLE " + index(key) + " USING fts5(terms,content='',contentless_delete=1)"
          );
          return key;
        });
        if (root)
          try {
            await sync(lib(scope, id), true);
          } catch (e) {
            await execute({ action: "remove", scope, lib: id });
            throw e;
          }
        return { id };
      }
      case "share": {
        const l = lib(scope, p.lib);
        const target = clean(p.target, 512);
        if (scope === "*" || target === "*" || target === scope)
          throw Error("\u53EA\u5141\u8BB8\u5171\u4EAB\u7ED9\u5176\u4ED6\u9879\u76EE");
        if (p.enabled === true)
          run(
            "INSERT OR IGNORE INTO shares(lib,target) VALUES(?,?)",
            l.id,
            target
          );
        else run("DELETE FROM shares WHERE lib=? AND target=?", l.id, target);
        return {};
      }
      case "relocate":
        return relocate(lib(scope, p.lib), p.root);
      case "sync":
        return sync(lib(scope, p.lib), !p.background);
      case "upload":
        return upload(lib(scope, p.lib), p);
      case "list": {
        const l = readable(scope, p.lib);
        return all(
          "SELECT id,title,path,hash,linked FROM docs WHERE lib=? AND (instr(lower(title),lower(?)) OR instr(lower(path),lower(?))) ORDER BY path LIMIT 100 OFFSET ?",
          l.id,
          p.filter || "",
          p.filter || "",
          Math.max(0, Number(p.offset) || 0)
        );
      }
      case "preview": {
        const l = readable(scope, p.lib);
        const d = get(
          "SELECT * FROM docs WHERE lib=? AND path=?",
          l.id,
          clean(p.path, 2048)
        );
        if (!d || p.hash && d.hash !== p.hash || !await current(l) || !await valid(l, d))
          throw Error("\u6765\u6E90\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u540C\u6B65\u540E\u91CD\u67E5");
        const file = l.root ? join2(l.root, d.path) : join2(home, "raw", String(l.id), d.blob);
        const b = await readFile2(file);
        if (sha(b) !== d.hash) throw Error("\u6765\u6E90\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u540C\u6B65\u540E\u91CD\u67E5");
        const parsed = isOffice(d.path) ? {
          source: get("SELECT body FROM office_text WHERE doc=?", d.id)?.body
        } : await parseFile(d.path, b);
        readable(scope, l.id);
        if (!parsed.source || !get("SELECT 1 FROM docs WHERE id=? AND hash=?", d.id, d.hash))
          throw Error("\u6765\u6E90\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u5BFC\u5165");
        return {
          title: d.title,
          path: d.path,
          source: parsed.source,
          links: JSON.parse(d.links),
          hash: d.hash
        };
      }
      case "enabled":
        lib(scope, p.lib);
        run(
          "UPDATE libraries SET enabled=? WHERE id=?",
          p.enabled === true ? 1 : 0,
          p.lib
        );
        return {};
      case "remove": {
        const l = lib(scope, p.lib);
        const blobs = all(
          "SELECT blob FROM docs WHERE lib=? AND blob IS NOT NULL",
          l.id
        );
        tx(() => {
          run(
            "INSERT OR IGNORE INTO file_queue SELECT lib,blob FROM docs WHERE lib=? AND blob IS NOT NULL",
            l.id
          );
          db.exec("DROP TABLE " + index(l.id));
          run("DELETE FROM libraries WHERE id=?", l.id);
        });
        for (const { blob } of blobs) await discard(l, blob);
        return {};
      }
      case "forgetFile": {
        const l = lib(scope, p.lib), d = get("SELECT * FROM docs WHERE lib=? AND id=?", l.id, p.doc);
        if (l.root || !d || p.hash !== d.hash) throw Error("\u4E0D\u53EF\u79FB\u9664\u6B64\u8D44\u6599");
        tx(() => dropDoc(l, d.id));
        await discard(l, d.blob);
        return {};
      }
      case "capture": {
        if (scope === "*") throw Error("\u4EC5\u53EF\u5728\u9879\u76EE\u4E2D\u5F00\u542F");
        run(
          "INSERT OR REPLACE INTO settings VALUES (?,?)",
          "capture/" + scope,
          Number(p.enabled === true)
        );
        return {};
      }
      case "remember": {
        if (p.origin === "chat" && (scope === "*" || !get("SELECT value FROM settings WHERE key=?", "capture/" + scope)?.value))
          return { saved: false };
        const body = clean(p.body, 1200);
        return tx(() => {
          let id = p.id;
          if (id) {
            if (get(
              "SELECT 1 FROM notes WHERE scope=? AND body=? AND id<>?",
              scope,
              body,
              id
            ))
              throw Error("\u8BE5\u8BB0\u5FC6\u5DF2\u5B58\u5728");
            if (!run(
              "UPDATE notes SET body=?,updated=max(updated+1,?) WHERE id=? AND scope=? AND body=?",
              body,
              Date.now(),
              id,
              scope,
              p.previous
            ).changes)
              throw Error("\u8BB0\u5FC6\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0");
            run("DELETE FROM note_fts WHERE rowid=?", id);
          } else {
            const r = run(
              "INSERT OR IGNORE INTO notes(scope,body,updated,origin) VALUES (?,?,?,?)",
              scope,
              body,
              Date.now(),
              p.origin || "panel"
            );
            if (!r.changes) return { saved: true, unchanged: true };
            id = r.lastInsertRowid;
          }
          run(
            "INSERT INTO note_fts(rowid,bucket,terms) VALUES (?,?,?)",
            id,
            noteBucket(scope),
            words(body).join(" ")
          );
          return { saved: true };
        });
      }
      case "forget":
        return tx(() => {
          if (run("DELETE FROM notes WHERE scope=? AND id=?", scope, p.id).changes)
            run("DELETE FROM note_fts WHERE rowid=?", p.id);
          return {};
        });
      case "auto":
        run(
          "UPDATE settings SET value=? WHERE key='auto'",
          p.enabled === true ? 1 : 0
        );
        return {};
      default:
        throw Error("\u4E0D\u652F\u6301\u7684\u64CD\u4F5C");
    }
  }
  return { execute, recover, close: () => db.close() };
}

// src/worker.mjs
var store = openStore(workerData.home, workerData.reader);
var queue = workerData.reader ? Promise.resolve() : store.recover();
parentPort.on("message", ({ id, p }) => {
  queue = queue.then(async () => {
    try {
      if (p.until && Date.now() >= p.until) throw Error("\u5DF2\u8DF3\u8FC7\u8FC7\u671F\u67E5\u8BE2");
      const value = await store.execute(p);
      parentPort.postMessage({ id, value });
    } catch (e) {
      parentPort.postMessage({ id, error: e.message });
    }
  });
});
await queue;
parentPort.postMessage({ ready: true });
