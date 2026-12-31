import { mathRequest } from './model.mjs';
import { causes, mediaPattern } from './math.mjs';
import { decodeImage,imageUrl,pdfPage } from './math-media.mjs';
import { coaching, prompts } from './coaching.mjs';
import { examProvider } from './bot-bridge.mjs';
import manifest from '../package.json' with { type: 'json' };
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename, extname, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import {
  MODEL_BATCH_SIZE, RETRY_SIZE, RETRY_TITLE, stemKey,
  isImageName,
  sections,
  types,
  validateQuestions,
  grade,
  validateResponse,
  progress,
} from './exam.mjs';
import { expansionCounts, expansionPlan, validPattern, selectFromBank, sourceConfig } from './bank.mjs';
import { selectEvidence } from './follow-up.mjs';
import {
  answerFollowUp,
  LEARNER_TIERS,
  readModelCatalog,
  generate as generateQuestions,
  generateKnowledgeMap,
  explainTopicWithModel,
} from './model.mjs';
import { courseText, sampleText, demoRows } from './demo.mjs';

const MAX_BYTES = 12 * 1024 * 1024;
const json = JSON.stringify;
function required(value, hint) {
  if (!value) throw Error(hint);
  return value;
}
function convert(bytes, name) {
  const ext = extname(name).toLowerCase();
  if (
    !isImageName(name) && !['.html', '.htm', '.csv', '.tsv'].includes(ext) &&
    !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) &&
    !bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4]))
  ) {
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (
        !/[\x00-\x08\x0b\x0e-\x1f]/.test(text) &&
        !/^\s*<(?:html|!doctype html)\b/i.test(text)
      ) {
        if (text.length > 2000000) throw Error('文件正文过长');
        return Promise.resolve({
          markdown: text.replace(/\r\n?/g, '\n'),
          warning: text.trim() ? '' : '正文为空，请补录 Markdown',
        });
      }
    } catch {
      /* Try the document converter for other encodings. */
    }
  }
  return new Promise((resolve) => {
    const child = execFile(
      'python3',
      ['-I', fileURLToPath(new URL('./convert.py', import.meta.url)), ext],
      { timeout: 100000, maxBuffer: 12 * 1024 * 1024 },
      (error, stdout) => {
        try {
          if (error) throw error;
          resolve(JSON.parse(stdout));
        } catch (e) {
          resolve({
            markdown: '',
            warning: '解析失败，可补录 Markdown。' + e.message.slice(0, 200),
          });
        }
      },
    );
    child.stdin.on('error', () => {});
    child.stdin.end(bytes);
  });
}
export function openStore(dir, ctx) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'course-exam.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS courses(id TEXT PRIMARY KEY,name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS project_lifecycle(course TEXT PRIMARY KEY, epoch TEXT NOT NULL, deleted_at INTEGER);
    CREATE VIEW IF NOT EXISTS active_courses AS SELECT c.*, l.epoch FROM courses c
      LEFT JOIN project_lifecycle l ON l.course=c.id WHERE l.deleted_at IS NULL;
    CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY,course TEXT,role TEXT,name TEXT,sha TEXT,bytes BLOB);
    CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY,doc TEXT,markdown TEXT,warning TEXT);
    CREATE TABLE IF NOT EXISTS sample_rules(course TEXT,versions TEXT,rules TEXT NOT NULL,PRIMARY KEY(course,versions));
    CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,course TEXT,data TEXT);
    CREATE TABLE IF NOT EXISTS papers(id TEXT PRIMARY KEY,course TEXT,title TEXT,ids TEXT,config TEXT);
    CREATE TABLE IF NOT EXISTS rounds(id TEXT PRIMARY KEY,course TEXT,paper TEXT,title TEXT,mode TEXT,ids TEXT);
    CREATE TABLE IF NOT EXISTS exam_drafts(
      round TEXT PRIMARY KEY,course TEXT NOT NULL,position INTEGER NOT NULL,revision INTEGER NOT NULL,entries TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS bank_draws(paper TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS paper_origins(paper TEXT PRIMARY KEY,parent TEXT NOT NULL,mode TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS material_copies(target TEXT,source_version INTEGER,doc TEXT NOT NULL,PRIMARY KEY(target,source_version));
    CREATE TABLE IF NOT EXISTS learner_profiles(course TEXT PRIMARY KEY,tier TEXT NOT NULL,note TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS knowledge_maps(course TEXT,versions TEXT,map_json TEXT NOT NULL,PRIMARY KEY(course,versions));
    CREATE TABLE IF NOT EXISTS topic_explanations(course TEXT,cache_key TEXT,content TEXT NOT NULL,PRIMARY KEY(course,cache_key));
    CREATE TABLE IF NOT EXISTS explanation_versions(
      id INTEGER PRIMARY KEY, course TEXT NOT NULL, topic TEXT NOT NULL, question TEXT NOT NULL, tier TEXT NOT NULL,
      cache_key TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER);
    CREATE INDEX IF NOT EXISTS explanation_scope ON explanation_versions(course,topic,question,tier,id);
    CREATE UNIQUE INDEX IF NOT EXISTS explanation_legacy ON explanation_versions(course,cache_key) WHERE created_at IS NULL;
    -- Earlier builds stored only the latest content per key, without a timestamp.
    INSERT OR IGNORE INTO explanation_versions(course,topic,question,tier,cache_key,content)
      SELECT course, json_extract(cache_key,'$[0]'), json_extract(cache_key,'$[1]'), json_extract(cache_key,'$[3]'), cache_key, content
      FROM topic_explanations WHERE json_valid(cache_key) AND trim(content) <> '' ORDER BY rowid;
    CREATE TABLE IF NOT EXISTS question_dialogue(course TEXT,q TEXT,turn INTEGER,message TEXT NOT NULL,content TEXT NOT NULL,citations TEXT NOT NULL,PRIMARY KEY(course,q,turn));
    CREATE TABLE IF NOT EXISTS review_schedule(course TEXT,q TEXT,reps INTEGER NOT NULL,interval_days REAL NOT NULL,ease REAL NOT NULL,due_at INTEGER NOT NULL,PRIMARY KEY(course,q));
    CREATE TABLE IF NOT EXISTS math_media(course TEXT,id TEXT,bytes BLOB NOT NULL,PRIMARY KEY(course,id));
    CREATE TABLE IF NOT EXISTS math_errors(course TEXT,q TEXT,cause TEXT,PRIMARY KEY(course,q));
    CREATE TABLE IF NOT EXISTS bookmarks(course TEXT,q TEXT,created_at INTEGER NOT NULL,PRIMARY KEY(course,q));
    CREATE TABLE IF NOT EXISTS lessons(course TEXT,round TEXT PRIMARY KEY,plan TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS practice_notes(course TEXT,round TEXT,q TEXT,steps INTEGER DEFAULT 0,manual INTEGER DEFAULT 0,at INTEGER,PRIMARY KEY(round,q));
    CREATE TABLE IF NOT EXISTS answers(seq INTEGER PRIMARY KEY,round TEXT,q TEXT,value TEXT,correct INTEGER,checks TEXT,UNIQUE(round,q));`);
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const dueQuestions = (c) => all(
    'SELECT q FROM review_schedule WHERE course=? AND due_at<=? ORDER BY due_at ASC',
    c, Date.now(),
  ).map((r) => r.q);
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const value = fn();
      db.exec('COMMIT');
      return value;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  const course = (id) =>
    required(one('SELECT * FROM active_courses WHERE id=?', id), '项目不存在或已删除，请刷新项目列表');
  const doc = (id, c) =>
    required(
      one(
        'SELECT id,course,name,role FROM docs WHERE id=? AND course=?',
        id,
        c,
      ),
      '找不到课程材料',
    );
  function material(c) {
    return all(
      'SELECT d.id,d.role,d.name,d.sha,v.id AS version,v.markdown,v.warning FROM docs d LEFT JOIN versions v ON v.id=(SELECT max(id) FROM versions WHERE doc=d.id) WHERE d.course=? ORDER BY d.rowid',
      c,
    ).map((d) => ({
      ...d,
      markdown: d.markdown ?? '',
      warning: d.warning ?? '原件已保存，待解析',
    }));
  }
  function records(c) {
    const questions = all(
      'SELECT data FROM questions WHERE course=? ORDER BY rowid',
      c,
    ).map((r) => JSON.parse(r.data));
    const papers = all(
      'SELECT p.*, o.parent, o.mode AS reuseMode, EXISTS(SELECT 1 FROM bank_draws b WHERE b.paper=p.id) AS fromBank FROM papers p LEFT JOIN paper_origins o ON o.paper=p.id WHERE p.course=? ORDER BY p.rowid DESC',
      c,
    ).map((r) => ({
      ...r,
      ids: JSON.parse(r.ids),
      config: JSON.parse(r.config),
    }));
    const rounds = all(
      'SELECT * FROM rounds WHERE course=? ORDER BY rowid DESC',
      c,
    ).map((r) => ({ ...r, ids: JSON.parse(r.ids), answers: {} }));
    const map = new Map(rounds.map((r) => [r.id, r]));
    for (const d of all('SELECT * FROM exam_drafts WHERE course=?', c)) {
      map.get(d.round).draft = { position: d.position, revision: d.revision, values: JSON.parse(d.entries) };
    }
    for (const row of all('SELECT round,plan FROM lessons WHERE course=?', c)) {
      map.get(row.round).lesson = JSON.parse(row.plan);
    }
    for (const note of all('SELECT round,q,steps,manual FROM practice_notes WHERE course=? AND steps+manual>0', c)) {
      const r = map.get(note.round);
      (r.help ??= {})[note.q] = { steps: note.steps, manual: note.manual };
    }
    for (const a of all(
      'SELECT a.*,n.steps+n.manual AS hints,n.at FROM answers a JOIN rounds r ON r.id=a.round LEFT JOIN practice_notes n ON n.round=a.round AND n.q=a.q WHERE r.course=? ORDER BY a.seq',
      c,
    )) {
      map.get(a.round).answers[a.q] = {
        seq: a.seq, at: a.at, hints: a.hints || 0,
        value: JSON.parse(a.value),
        correct: a.correct === null ? null : !!a.correct,
        checks: JSON.parse(a.checks ?? 'null'),
      };
    }
    return { questions, papers, rounds, ...progress(questions, rounds) };
  }
  function putOriginal(c, role, name, bytes) {
    if (
      !['course', 'sample'].includes(role) ||
      !bytes.length ||
      bytes.length > MAX_BYTES
    )
      throw Error('材料必须在 1 字节至 12 MB 之间，并指定用途');
    const id = randomUUID();
    run(
      'INSERT INTO docs VALUES(?,?,?,?,?,?)',
      id,
      c,
      role,
      name,
      createHash('sha256').update(bytes).digest('hex'),
      bytes,
    );
    return id;
  }
  const version = (id, markdown, warning) =>
    Number(
      run(
        'INSERT INTO versions(doc,markdown,warning) VALUES(?,?,?)',
        id,
        markdown,
        warning,
      ).lastInsertRowid,
    );
  function addMedia(c,url) {
    const bytes=decodeImage(url);
    const id=createHash('sha256').update(bytes).digest('hex');
    run('INSERT OR IGNORE INTO math_media VALUES(?,?,?)',c,id,bytes);
    return id;
  }
  function getMedia(c,id){
    return required(one('SELECT bytes FROM math_media WHERE course=? AND id=?',c,id),'找不到项目内配图，请重新导入').bytes;
  }
  function contents(c, config) {
    const sources = [],
      samples = [], sampleVersions = [];
    for (const entry of config) {
      const row = required(
        one(
          'SELECT d.name,d.role,v.markdown,v.id FROM versions v JOIN docs d ON d.id=v.doc WHERE v.id=? AND d.course=?',
          entry.version,
          c,
        ),
        '材料版本不存在',
      );
      if (row.role === 'sample') {
        samples.push(row.markdown);
        sampleVersions.push(row.id);
      }
      else
        for (const s of sections(row.markdown)) {
          if (!entry.sections || entry.sections.includes(s.index))
            sources.push({
              ...s,
              figure:[...s.text.matchAll(mediaPattern)][0]?.[2],
              referenceOnly:/!\[(课程原页|原图)\]\(wtt:/.test(s.text),
              version: row.id,
              key: row.id + '#' + s.index,
              name: row.name,
            });
        }
    }
    return { sources, samples: samples.join('\n\n'), sampleVersions };
  }
  function questionContent(c, question, fallback) {
    const content = contents(c, fallback);
    if (question.sampleVersions && json(question.sampleVersions) !== json(content.sampleVersions)) {
      const { samples, sampleVersions } = contents(c, question.sampleVersions.map(version => ({ version })));
      return { ...content, samples, sampleVersions };
    }
    return content;
  }
  async function generate(c, options, signal) {
    const versions = options.sampleVersions ?? [];
    const key = json(versions);
    const epoch = course(c).epoch;
    const read = () => one('SELECT rules FROM sample_rules WHERE course=? AND versions=?', c, key);
    async function loadRules(analyze) {
      const cached = read();
      if (cached) return JSON.parse(cached.rules);
      const rules = await analyze();
      signal.throwIfAborted();
      return transaction(() => {
        if (course(c).epoch !== epoch) throw Error('项目已发生变化，请重新打开');
        run('INSERT OR IGNORE INTO sample_rules VALUES(?,?,?)', c, key, json(rules));
        return JSON.parse(read().rules);
      });
    }
    const rows = await generateQuestions(ctx, { ...options, loadRules, readImage:id=>getMedia(c,id) }, signal);
    return rows.map(q => ({ ...q, sampleVersions: versions }));
  }
  function saveQuestions(c, rows) {
    return rows.map((q) => {
      const id = randomUUID();
      run('INSERT INTO questions VALUES(?,?,?)', id, c, json({ ...q, id }));
      return id;
    });
  }
  function savePaper(c, title, ids, config) {
    const id = randomUUID();
    run(
      'INSERT INTO papers VALUES(?,?,?,?,?)',
      id,
      c,
      title,
      json(ids),
      json(config),
    );
    return id;
  }
  function start(c, paper, title, mode, ids) {
    if (!ids.length) throw Error('本轮暂无可练的题目');
    const id = randomUUID();
    run(
      'INSERT INTO rounds VALUES(?,?,?,?,?,?)',
      id,
      c,
      paper,
      title,
      mode,
      json(ids),
    );
    if (mode === 'exam') run('INSERT INTO exam_drafts VALUES(?,?,0,0,?)', id, c, '{}');
    return id;
  }

  function updateSchedule(c, round, q, isCorrect) {
    const now = Date.now();
    run('INSERT INTO practice_notes(course,round,q,at) VALUES(?,?,?,?) ON CONFLICT(round,q) DO UPDATE SET at=excluded.at',
      c, round, q, now);
    const { hints } = one('SELECT steps+manual AS hints FROM practice_notes WHERE round=? AND q=?', round, q);
    const prev = one('SELECT reps,interval_days,ease FROM review_schedule WHERE course=? AND q=?', c, q);
    const prevReps = prev?.reps ?? 0;
    const prevInterval = prev?.interval_days ?? 0;
    const prevEase = prev?.ease ?? 2.3;
    let reps, intervalDays, ease, dueAt;
    if (!isCorrect || hints) {
      reps = 0;
      intervalDays = 0;
      ease = Math.max(1.3, prevEase - 0.2);
      dueAt = now;
    } else {
      reps = prevReps + 1;
      intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(4, Math.round(prevInterval * prevEase));
      ease = Math.min(2.8, prevEase + 0.05);
      dueAt = now + intervalDays * 86400000;
    }
    run('INSERT OR REPLACE INTO review_schedule VALUES(?,?,?,?,?,?)', c, q, reps, intervalDays, ease, dueAt);
  }

  function recordAnswer(c, round, q, value, blank = false) {
    const correct = blank ? false : grade(q, value);
    run('INSERT INTO answers(round,q,value,correct) VALUES(?,?,?,?)',
      round, q.id, json(value), correct === null ? null : Number(correct));
    if (correct !== null) updateSchedule(c, round, q.id, correct);
  }

  function demo() {
    if (one('SELECT id FROM active_courses WHERE id=?', 'demo')) return 'demo';
    if (one('SELECT id FROM courses WHERE id=?', 'demo')) throw Error('示例在「已删除项目」中，可到项目管理恢复');
    return transaction(() => {
      run('INSERT INTO courses VALUES(?,?)', 'demo', '项目变更管理 · 示例');
      run('INSERT INTO project_lifecycle VALUES(?,?,NULL)', 'demo', randomUUID());
      const config = [
        [courseText, 'course', '变更管理.md'],
        [sampleText, 'sample', '考试样题.txt'],
      ].map(([s, r, n]) => ({
        version: version(putOriginal('demo', r, n, Buffer.from(s)), s, ''),
        ...(r === 'course'
          ? { sections: sections(s).map((x) => x.index) }
          : {}),
      }));
      const { sources } = contents('demo', config),
        rows = demoRows(sources);
      const valid = validateQuestions(
        rows,
        { single: 3, multi: 1, judge: 1, essay: 1 },
        sources,
      );
      const ids = saveQuestions('demo', valid);
      savePaper('demo', '变更管理随堂测验', ids.slice(0, 4), config);
      return 'demo';
    });
  }
  // Keep failed large-paper jobs isolated by project, exact request, model and question-bank snapshot.
  const unfinished = new Map();
  async function generatePaper(p, options, signal) {
    const epoch = course(p.course).epoch;
    const key = json([p.action, p.course, epoch, p.paper, p.title, p.config, p.counts,
      p.selection || ctx.get('agentDefaultModel')?.currentSelection(), options.existing.map((q) => q.id)]);
    const completedBatches = unfinished.get(key) || [];
    unfinished.delete(key);
    try {
      return await generate(p.course, { ...options, completedBatches }, signal);
    } catch (error) {
      if (completedBatches.length && one('SELECT epoch FROM active_courses WHERE id=?', p.course)?.epoch === epoch) {
        unfinished.set(key, completedBatches);
        if (unfinished.size > 3) unfinished.delete(unfinished.keys().next().value);
      }
      throw error;
    }
  }
  const activeBanks = new Set();
  async function expandBank(c, p, signal, onProgress, commit) {
    if (!Number.isSafeInteger(p.target) || p.target < 1) throw Error('目标总题数须为正整数');
    if (!validPattern(p.counts)) throw Error('题型比例须为非负整数，至少一种大于 0');
    if (activeBanks.has(c)) throw Error('本项目正在扩充题库');
    const docs = material(c);
    const courseDocs = docs.filter((d) => d.role === 'course' && d.markdown.trim());
    const sample = p.sampleVersion == null ? null : required(docs.find((d) =>
      d.role === 'sample' && d.version === p.sampleVersion && d.markdown.trim()), '所选样题版本已变化，请刷新');
    const groups = courseDocs.map((doc) => ({
      version: doc.version, sources: contents(c, [{ version: doc.version }]).sources,
    })).filter((g) => g.sources.length);
    if (!groups.length) throw Error('请先导入有正文的课程资料');
    activeBanks.add(c);
    try {
      for (;;) {
        signal.throwIfAborted();
        const existing = records(c).questions;
        onProgress?.(existing.length, p.target);
        if (existing.length >= p.target) return { count: existing.length };
        const byVersion = Map.groupBy(existing, (q) => q.source.version);
        const used = (g) => byVersion.get(g.version)?.length || 0;
        const group = groups.reduce((a, b) => used(a) <= used(b) ? a : b);
        const amount = Math.min(MODEL_BATCH_SIZE, p.target - existing.length,
          Math.max(1, Math.ceil(p.target / groups.length) - used(group)));
        const cited = Map.groupBy(byVersion.get(group.version) || [], (q) => q.source.key);
        const sources = group.sources.map((s) => ({ s, tie: Math.random() }))
          .sort((a, b) => (cited.get(a.s.key)?.length || 0) - (cited.get(b.s.key)?.length || 0) || a.tie - b.tie)
          .slice(0, Math.max(24, amount * 8)).map(({ s }) => s);
        const plan = expansionPlan(existing, p.counts, p.target - existing.length);
        const missing = expansionCounts([], plan, amount);
        let prior = existing;
        for (let attempt = 0; attempt < 3; attempt++) {
          const rows = await generate(c, {
            sources, counts: missing, existing: prior, allowPartial: true,
            samples: sample?.markdown || '', sampleVersions: sample ? [sample.version] : [], selection: p.selection,
          }, signal);
          signal.throwIfAborted();
          const size = commit(() => {
            const current = records(c).questions;
            const stems = new Set(current.map(q => stemKey(q)));
            const room = Math.max(0, p.target - current.length);
            const fresh = rows.filter(q => !stems.has(stemKey(q))).slice(0, room);
            for (const q of fresh) missing[q.type]--;
            saveQuestions(c, fresh);
            prior = current.concat(fresh);
            return prior.length;
          });
          onProgress?.(size, p.target);
          if (size >= p.target) return { count: size };
          const gaps = Object.keys(types).filter(t => missing[t] > 0);
          if (!gaps.length) break;
          if (attempt === 2) {
            const detail = gaps.map(t => types[t] + ' ' + missing[t] + ' 道').join('、');
            throw Error('模型连续三次未补齐本批题目，仍缺' + detail + '。已入库 ' + size + ' / ' + p.target + ' 道，可继续扩充。');
          }
        }
      }
    } finally {
      activeBanks.delete(c);
    }
  }
  async function dispatch(p, signal = new AbortController().signal, onProgress) {
    if (p.action === 'models') {
      const cat = await readModelCatalog(ctx);
      return {
        groups: cat.groups.filter((g) => cat.routableProviders.includes(g.id)),
        default: cat.default,
        failures: cat.failures || [],
      };
    }
    if (p.action === 'list') {
      const projects = all(`SELECT c.id,c.name,l.deleted_at AS deletedAt,
        (SELECT count(*) FROM docs WHERE course=c.id) AS files,
        (SELECT count(*) FROM questions WHERE course=c.id) AS questions,
        (SELECT count(*) FROM papers WHERE course=c.id) AS papers
        FROM courses c LEFT JOIN project_lifecycle l ON l.course=c.id ORDER BY c.rowid DESC`);
      return {
        courses: projects.filter((p) => p.deletedAt == null),
        deleted: projects.filter((p) => p.deletedAt != null).sort((a,b) => b.deletedAt - a.deletedAt),
        model: ctx.get('agentDefaultModel')?.currentSelection()?.model || '',
      };
    }
    if (p.action === 'deleteProject' || p.action === 'restoreProject') {
      return transaction(() => {
        const project = required(one(`SELECT c.id,c.name,l.deleted_at FROM courses c
          LEFT JOIN project_lifecycle l ON l.course=c.id WHERE c.id=?`, p.course), '项目不存在，请刷新列表');
        const c = project.id;
        if (p.action === 'restoreProject') {
          if (project.deleted_at == null) throw Error('项目已恢复，请刷新列表');
          let name = project.name;
          for (let i = 1; one('SELECT id FROM active_courses WHERE name=? COLLATE NOCASE', name); i++)
            name = project.name.slice(0, 100) + '（恢复 ' + i + '）';
          run('UPDATE courses SET name=? WHERE id=?', name, c);
          run('UPDATE project_lifecycle SET epoch=?,deleted_at=NULL WHERE course=?', randomUUID(), c);
          return { id: c, name };
        }
        if (p.name !== project.name || p.archived !== (project.deleted_at != null) ||
            !['keep', 'purge'].includes(p.mode) || (p.archived && p.mode !== 'purge'))
          throw Error('项目或删除选项已变化，请刷新列表后重新确认');
        if (p.mode === 'keep') {
          run('INSERT OR REPLACE INTO project_lifecycle VALUES(?,?,?)', c, randomUUID(), Date.now());
        } else {
          run('DELETE FROM answers WHERE round IN (SELECT id FROM rounds WHERE course=?)', c);
          run('DELETE FROM bank_draws WHERE paper IN (SELECT id FROM papers WHERE course=?)', c);
          run('DELETE FROM paper_origins WHERE paper IN (SELECT id FROM papers WHERE course=?)', c);
          // Versions use SQLite integer IDs. Drop copy mappings before deleted IDs can be reused.
          run(`DELETE FROM material_copies WHERE target=? OR source_version IN
            (SELECT v.id FROM versions v JOIN docs d ON d.id=v.doc WHERE d.course=?)`, c, c);
          run('DELETE FROM versions WHERE doc IN (SELECT id FROM docs WHERE course=?)', c);
          for (const table of ['exam_drafts','math_media','math_errors','bot_imports', 'practice_notes', 'lessons', 'rounds', 'papers', 'questions', 'docs', 'sample_rules', 'learner_profiles', 'knowledge_maps', 'topic_explanations', 'explanation_versions', 'question_dialogue', 'review_schedule', 'bookmarks', 'project_lifecycle'])
            run('DELETE FROM ' + table + ' WHERE course=?', c);
          run('DELETE FROM courses WHERE id=?', c);
        }
        for (const key of unfinished.keys()) if (JSON.parse(key)[1] === c) unfinished.delete(key);
        return { id: c };
      });
    }
    if (p.action === 'demo') return { id: demo() };
    if (p.action === 'create' || p.action === 'renameProject') {
      const name = String(p.name ?? '')
        .trim()
        .slice(0, 120);
      required(name, '请填写项目名称');
      const id = p.action === 'create' ? randomUUID() : course(p.course).id;
      return transaction(() => {
        if (
          one(
            'SELECT id FROM active_courses WHERE name=? COLLATE NOCASE AND id<>?',
            name,
            id,
          )
        )
          throw Error('已有同名项目，请换一个名称');
        if (p.action === 'create')
          run('INSERT INTO courses VALUES(?,?)', id, name);
        else run('UPDATE courses SET name=? WHERE id=?', name, id);
        return { id };
      });
    }
    const { id: c, epoch } = course(p.course);
    // Delayed model and conversion results must not write into a removed or restored project.
    const commit = (fn) => transaction(() => {
      if (course(c).epoch !== epoch) throw Error('项目已发生变化，请重新打开');
      return fn();
    });
    switch (p.action) {
      case 'figure':
        return {image:imageUrl(getMedia(c,p.id))};
      case 'pdfPage': {
        const d=required(one('SELECT bytes FROM docs WHERE course=? AND id=?',c,p.id),'找不到原件');
        return pdfPage(d.bytes,p.page,signal);
      }
      case 'readMath': {
        if(!['read','transcribe','handwriting'].includes(p.task))throw Error('请选择识别方式');
        const text=String(p.text||'').trim();
        if(!p.image&&!text||text.length>45000)throw Error('请提供图片或不超过 45000 字的内容');
        const refs=p.image?[]:[...new Set([...text.matchAll(mediaPattern)].map(m=>m[2]))];
        if(refs.length>4)throw Error('每次最多识别 4 幅插图，请分段选择正文');
        const images=p.image?[decodeImage(p.image)]:refs.map(id=>getMedia(c,id));
        const result=await mathRequest(ctx,p.task,{text,figureOrder:refs},images,p.selection,signal);
        return {...result,figureOrder:refs};
      }
      case 'mathVariant':
      case 'mathReview':
      case 'errorCause': {
        const question=JSON.parse(required(one('SELECT data FROM questions WHERE course=? AND id=?',c,p.q),'题目不存在').data);
        if(p.action==='errorCause'){
          if(p.cause!==''&&!causes.includes(p.cause))throw Error('未知错因');
          required(one('SELECT 1 FROM answers WHERE q=? AND correct=0',p.q),'尚未答错此题');
          return commit(()=>{
            run('INSERT OR REPLACE INTO math_errors VALUES(?,?,?)',c,p.q,p.cause);
            return {cause:p.cause};
          });
        }
        const images=question.figure?[getMedia(c,question.figure)]:[];
        if(p.action==='mathVariant')return mathRequest(ctx,'variant',{question,strategy:String(p.strategy||'同类').slice(0,100)},images,p.selection,signal);
        const saved=required(one('SELECT value FROM answers WHERE round=? AND q=?',p.round,p.q),'请先提交答案');
        if(p.image)images.push(decodeImage(p.image));
        return mathRequest(ctx,'review',{question,value:JSON.parse(saved.value),handwriting:!!p.image},images,p.selection,signal);
      }
      case 'saveMath':
        return commit(()=>{
          const title=String(p.title||'').trim();
          if(!title||title.length>120)throw Error('请填写 1–120 字的名称');
          const rows=p.rows;
          if(!Array.isArray(rows)||!rows.length||rows.length>60)throw Error('一次请核对 1–60 道题');
          const line=s=>String(s||'').replace(/[\r\n]+/g,' ').trim();
          const counts={};
          const body=rows.map((q,i)=>{
            if(!Object.hasOwn(types,q.type))throw Error('请检查第 '+(i+1)+' 题题型');
            counts[q.type]=(counts[q.type]||0)+1;
            const origin=q.origin?doc(q.origin,c).name:'';
            const figure=q.image?addMedia(c,q.image):'';
            const choices=(q.options||[]).map((o,j)=>String.fromCharCode(65+j)+'. '+line(o)).join('　');
            const solution=['fill','essay'].includes(q.type)?line(q.reference):(q.answer||[]).map(j=>String.fromCharCode(65+j)).join('、');
            return '# '+line(q.topic)+'\n'+(figure?'![题图](wtt:'+figure+') ':'')+(i+1)+'. '+line(q.stem)+' '+choices+'　答案：'+solution+'　解析：'+line(q.explanation)+(origin?'　来源：'+line(origin)+(Number.isInteger(q.page)?' 第 '+q.page+' 页':''):'');
          }).join('\n\n');
          if(body.length>2000000)throw Error('请分批保存');
          const materialId=putOriginal(c,'course',title+'.md',Buffer.from(body));
          const v=version(materialId,body,'');
          const {sources}=contents(c,[{version:v}]);
          let data;
          try {
            data=validateQuestions(rows.map((q,i)=>({...q,quote:sources[i].text,source:sources[i].key})),counts,sources,records(c).questions);
          } catch(e) {
            throw Error('本批未保存。'+e.message.replace('请重新生成','请修改后重新核对'));
          }
          const ids=saveQuestions(c,data);
          return {id:savePaper(c,title,ids,sourceConfig(data)),ids,materialId};
        });
      case 'state': {
        const docs = material(c);
        const courseVersions = docs
          .filter((d) => d.role === 'course' && d.markdown.trim() && d.version)
          .map((d) => d.version);
        const mapRow = courseVersions.length
          ? one('SELECT map_json FROM knowledge_maps WHERE course=? AND versions=?', c, json(courseVersions))
          : null;
        const profileRow = one('SELECT tier,note FROM learner_profiles WHERE course=?', c);
        const dueIds = dueQuestions(c);
        const bookmarks = all(
          'SELECT q FROM bookmarks WHERE course=? ORDER BY created_at DESC',
          c,
        ).map((r) => r.q);
        return {
          errorCauses:Object.fromEntries(all('SELECT q,cause FROM math_errors WHERE course=?',c).map(r=>[r.q,r.cause])),
          hostVersion: manifest.version,
          docs,
          profile: profileRow ? { tier: profileRow.tier, note: profileRow.note } : { tier: 'adult', note: '' },
          knowledgeMap: mapRow ? JSON.parse(mapRow.map_json) : null,
          dueIds,
          bookmarks,
          sampleRules: Object.fromEntries(all('SELECT versions,rules FROM sample_rules WHERE course=?', c)
            .map(row => [row.versions, JSON.parse(row.rules)])),
          sampleVersions: all(
            "SELECT v.id FROM versions v JOIN docs d ON d.id=v.doc WHERE d.course=? AND d.role='sample'",
            c,
          ).map((row) => row.id),
          ...records(c),
        };
      }
      case 'saveProfile': {
        const tier = String(p.tier ?? '').trim();
        if (!Object.hasOwn(LEARNER_TIERS, tier)) throw Error('请选择有效的学员档位');
        const note = String(p.note ?? '').trim().slice(0, 300);
        return commit(() => {
          run('INSERT OR REPLACE INTO learner_profiles VALUES(?,?,?)', c, tier, note);
          return { profile: { tier, note } };
        });
      }
      case 'generateMap': {
        const docs = material(c).filter((d) => d.role === 'course' && d.markdown.trim() && d.version);
        if (!docs.length) throw Error('请先导入带正文的课程资料，再生成学习地图');
        const versionsKey = json(docs.map((d) => d.version));
        if (!p.force) {
          const cached = one('SELECT map_json FROM knowledge_maps WHERE course=? AND versions=?', c, versionsKey);
          if (cached) return { map: JSON.parse(cached.map_json), cached: true };
        }
        const { sources } = contents(c, docs.map((d) => ({ version: d.version })));
        const knownTopics = [...new Set(records(c).questions.map((q) => q.topic).filter(Boolean))];
        const map = await generateKnowledgeMap(ctx, { sources, knownTopics, selection: p.selection }, signal);
        signal.throwIfAborted();
        return commit(() => {
          run('INSERT OR REPLACE INTO knowledge_maps VALUES(?,?,?)', c, versionsKey, json(map));
          return { map, cached: false };
        });
      }
      case 'dialogue':
      case 'followUp': {
        const row = required(one('SELECT data FROM questions WHERE course=? AND id=?', c, p.q), '本项目找不到该题');
        const question = JSON.parse(row.data);
        let value;
        if (p.round) {
          const answer = required(one(
            'SELECT a.value FROM answers a JOIN rounds r ON r.id=a.round WHERE r.course=? AND a.round=? AND a.q=?',
            c, p.round, p.q,
          ), '请先提交本题');
          value = JSON.parse(answer.value);
        }
        if (p.action === 'dialogue') {
          return all('SELECT turn,message,content,citations FROM question_dialogue WHERE course=? AND q=? ORDER BY turn', c, p.q)
            .map((item) => ({ ...item, citations: JSON.parse(item.citations) }));
        }
        const message = typeof p.message === 'string' ? p.message.trim() : '';
        required(message && message.length <= 1000, '请输入 1–1000 字的问题');
        const history = all('SELECT turn,message,content FROM question_dialogue WHERE course=? AND q=? ORDER BY turn DESC LIMIT 6', c, p.q).reverse();
        const last = history.at(-1);
        const turn = (last?.turn ?? 0) + 1;
        const conflict = '本题已有新对话，请刷新对话后再发送';
        required(p.after === turn - 1, conflict);
        const docs = material(c).filter((d) => d.role === 'course' && d.markdown.trim());
        const { sources } = contents(c, docs.map(({ version }) => ({ version })));
        const original = sources.find((s) => s.key === question.source.key)
          ?? contents(c, [{ version: question.source.version, sections: [question.source.index] }]).sources[0];
        required(original, '找不到本题的课程依据');
        const questions = all('SELECT data FROM questions WHERE course=?', c).map((r) => JSON.parse(r.data));
        const evidence = selectEvidence({ message, previous: last?.message, question, questions, original, sources });
        const profile = one('SELECT tier,note FROM learner_profiles WHERE course=?', c);
        const result = await answerFollowUp(ctx, {
          question, image:question.figure?getMedia(c,question.figure):null, value, profile, history, message, selection: p.selection, sources: evidence,
        }, signal);
        signal.throwIfAborted();
        return commit(() => {
          const insert = run('INSERT INTO question_dialogue VALUES(?,?,?,?,?,?) ON CONFLICT(course,q,turn) DO NOTHING',
            c, p.q, turn, message, result.content, json(result.citations));
          required(insert.changes, conflict);
          return { turn, message, ...result };
        });
      }
      case 'explanationHistory':
      case 'explainTopic': {
        const topic = String(p.topic ?? '').trim().slice(0, 120);
        required(topic, '请指定需要讲解的知识点');
        const savedProfile = one('SELECT tier,note FROM learner_profiles WHERE course=?', c) || { tier: 'adult', note: '' };
        const tier = p.tier !== undefined ? String(p.tier).trim() : savedProfile.tier;
        if (!Object.hasOwn(LEARNER_TIERS, tier)) throw Error('请选择有效的学员档位');
        const note = (p.note !== undefined ? String(p.note) : savedProfile.note).trim().slice(0, 300);
        const docs = material(c).filter((d) => d.role === 'course' && d.markdown.trim() && d.version);
        if (!docs.length) throw Error('请先导入带正文的课程资料');
        const allSources = contents(c, docs.map((d) => ({ version: d.version }))).sources;
        const sourceMap = new Map(allSources.map((s) => [s.key, s]));
        let question = null;
        if (p.questionId) {
          const qRow = one('SELECT data FROM questions WHERE id=? AND course=?', p.questionId, c);
          question = JSON.parse(required(qRow, '找不到当前项目中的题目').data);
        }
        const requestedKeys = Array.isArray(p.sourceKeys) ? p.sourceKeys : [];
        let picked = requestedKeys.map((k) => sourceMap.get(k)).filter(Boolean);
        if (!picked.length && question?.source?.key && sourceMap.has(question.source.key)) {
          picked = [sourceMap.get(question.source.key)];
        }
        if (!picked.length) {
          const matchingKeys = new Set(
            records(c).questions.filter((q) => q.topic === topic).map((q) => q.source?.key).filter(Boolean),
          );
          picked = allSources.filter((s) => matchingKeys.has(s.key)).slice(0, 4);
        }
        if (!picked.length) picked = allSources.slice(0, 4);
        const keys = picked.map(s => s.key);
        const questionId = question?.id ?? '';
        const cacheKey = json([topic, questionId, keys, tier, note]);
        const scope = [c, topic, questionId, tier];
        function history(versionId) {
          const rows = all(`SELECT id, created_at AS createdAt, cache_key, substr(content,1,100) AS excerpt
            FROM explanation_versions WHERE course=? AND topic=? AND question=? AND tier=? ORDER BY id DESC`, ...scope);
          const selected = versionId == null
            ? rows.find(r => r.cache_key === cacheKey) ?? rows[0]
            : required(rows.find(r => r.id === versionId), '未找到该讲解版本');
          const versions = rows.map(({ id, createdAt, cache_key, excerpt }, i) => {
            const [, , sources, , instructions] = JSON.parse(cache_key);
            return {
              id, number: rows.length - i, createdAt,
              summary: excerpt.replace(/^[#>*\s-]+/, '').split(/[。！？\n]/)[0].slice(0, 36),
              sourceChanged: json(sources) !== json(keys), noteChanged: instructions !== note,
            };
          });
          return {
            versions, versionId: selected?.id ?? null, tier,
            content: selected ? one('SELECT content FROM explanation_versions WHERE id=? AND course=?', selected.id, c).content : '',
          };
        }
        if (p.action === 'explanationHistory') return history(p.versionId);
        if (!p.force) {
          const cached = one(`SELECT content FROM explanation_versions WHERE course=? AND topic=? AND question=? AND tier=?
            AND cache_key=? ORDER BY id DESC LIMIT 1`, ...scope, cacheKey);
          if (cached) return p.includeHistory ? history() : { content: cached.content, cached: true, tier, note };
        }
        const content = await explainTopicWithModel(
          ctx,
          { topic, sources: picked, question, image:question?.figure?getMedia(c,question.figure):picked[0]?.figure?getMedia(c,picked[0].figure):null, profile: { tier, note }, selection: p.selection },
          signal,
        );
        signal.throwIfAborted();
        return commit(() => {
          const result = run(`INSERT INTO explanation_versions(course,topic,question,tier,cache_key,content,created_at)
            VALUES(?,?,?,?,?,?,?)`, ...scope, cacheKey, content, Date.now());
          return p.includeHistory ? history(result.lastInsertRowid) : { content, cached: false, tier, note };
        });
      }
      case 'projectFiles':
        return {
          files: all(
            `SELECT d.name,d.role,v.id AS version FROM docs d JOIN versions v
          ON v.id=(SELECT max(id) FROM versions WHERE doc=d.id) WHERE d.course=? ORDER BY d.rowid`,
            course(p.from).id,
          ),
        };
      case 'copyFiles': {
        const from = course(p.from).id;
        if (from === c || !Array.isArray(p.versions) || !p.versions.length)
          throw Error('请选择其他项目的材料');
        return commit(() => {
          const ids = [];
          for (const v of new Set(p.versions)) {
            const source = required(
              one(
                'SELECT d.*,v.markdown,v.warning FROM docs d JOIN versions v ON v.doc=d.id WHERE d.course=? AND v.id=?',
                from,
                v,
              ),
              '来源项目中找不到该材料版本',
            );
            const prior = one(
              'SELECT doc FROM material_copies WHERE target=? AND source_version=?',
              c,
              v,
            );
            if (prior) {
              ids.push(prior.doc);
              continue;
            }
            const id = putOriginal(c, source.role, source.name, source.bytes);
            for(const m of source.markdown.matchAll(mediaPattern))addMedia(c,imageUrl(getMedia(from,m[2])));
            version(id, source.markdown, source.warning);
            run('INSERT INTO material_copies VALUES(?,?,?)', c, v, id);
            ids.push(id);
          }
          return { ids };
        });
      }
      case 'reusePaper': {
        const state = records(c);
        const paper = required(
          state.papers.find((row) => row.id === p.paper),
          '本项目找不到该试卷',
        );
        const title = String(p.title ?? '').trim();
        if (!title || title.length > 120)
          throw Error('请输入 1–120 字的新卷名称');
        let rows;
        if (p.mode === 'fresh') {
          rows = await generatePaper(
            p,
            {
              ...contents(c, paper.config),
              counts: p.counts,
              onProgress,
              existing: state.questions,
              selection: p.selection,
            },
            signal,
          );
        } else if (
          p.mode !== 'existing' ||
          !Array.isArray(p.ids) ||
          !p.ids.length ||
          new Set(p.ids).size !== p.ids.length ||
          p.ids.some((id) => !paper.ids.includes(id))
        ) {
          throw Error('请从原卷中选择要另存的题目');
        }
        return commit(() => {
          const ids = rows
            ? saveQuestions(c, rows)
            : paper.ids.filter((id) => p.ids.includes(id));
          const id = savePaper(c, title, ids, paper.config);
          run('INSERT INTO paper_origins VALUES(?,?,?)', id, paper.id, p.mode);
          return { id };
        });
      }
      case 'import': {
        if (typeof p.base64 !== 'string' || p.base64.length > MAX_BYTES * 1.34)
          throw Error('单份材料限 12 MB');
        const bytes = Buffer.from(p.base64, 'base64'),
          name = basename(String(p.name || '材料.txt')).slice(0, 200);
        const archived=p.examOriginal&&(isImageName(name)||/\.pdf$/i.test(name));
        let {markdown,warning}=archived?{markdown:'',warning:'试卷原件 · 在「已有题目」中核对入库'}:await convert(bytes,name);
        return commit(() => {
          const id = putOriginal(c, p.role, name, bytes);
          if(p.image&&p.role==='course'&&isImageName(name))
            markdown='![课程原页](wtt:'+addMedia(c,p.image)+')\n'+markdown;
          if(p.figures && /\.md(?:own|x)?$|\.markdown$/i.test(name)){
            markdown=markdown.replace(/!\[([^\]\n]*)\]\(([^)\n]+)\)/g,(whole,alt,path)=>{
              const key=path.replace(/^\.\//,'').split('/').at(-1);
              if(!path.includes(':')&&Object.hasOwn(p.figures,key))return '!['+alt+'](wtt:'+addMedia(c,p.figures[key])+')';
              return whole;
            });
          }
          version(id, markdown, warning);
          return { id, warning };
        });
      }
      case 'recognizeImage': {
        const item = required(one(
          'SELECT d.name,d.bytes,v.id AS version,v.markdown FROM docs d JOIN versions v ON v.id=(SELECT max(id) FROM versions WHERE doc=d.id) WHERE d.id=? AND d.course=?',
          p.id, c,
        ), '找不到图片材料');
        if (!isImageName(item.name)) throw Error('请选择图片文件');
        if (item.version !== p.version || item.markdown.trim()) throw Error('材料已有正文或新版本，请刷新');
        const parsed = await convert(Buffer.from(item.bytes), item.name);
        if (!parsed.markdown.trim()) throw Error(parsed.warning || '未识别出文字，请补录 Markdown');
        return commit(() => {
          const last = one('SELECT max(id) AS id FROM versions WHERE doc=?', p.id).id;
          if (last !== p.version) throw Error('材料已有新版本，请刷新');
          return { version: version(p.id, parsed.markdown, parsed.warning), markdown: parsed.markdown };
        });
      }
      case 'original': {
        const d = doc(p.id, c);
        return {
          name: d.name,
          base64: Buffer.from(
            one('SELECT bytes FROM docs WHERE id=?', d.id).bytes,
          ).toString('base64'),
        };
      }
      case 'revise': {
        doc(p.id, c);
        if (
          typeof p.markdown !== 'string' ||
          !p.markdown.trim() ||
          p.markdown.length > 2000000
        )
          throw Error('请输入有效 Markdown（最多 200 万字）');
        return commit(() => {
          const last = one(
            'SELECT max(id) AS id FROM versions WHERE doc=?',
            p.id,
          ).id;
          if (last !== p.version) throw Error('材料已有新版本，请刷新后重试');
          for(const m of p.markdown.matchAll(mediaPattern))getMedia(c,m[2]);
          return { version: version(p.id, p.markdown, '') };
        });
      }
      case 'source': {
        const s = one(
          'SELECT v.markdown,d.name FROM versions v JOIN docs d ON d.id=v.doc WHERE v.id=? AND d.course=?',
          p.version,
          c,
        );
        required(s, '原文版本不存在');
        return p.full
          ? s
          : {
              name: s.name,
              section: sections(s.markdown).find((x) => x.index === p.index),
            };
      }
      case 'fillBank':
        return expandBank(c, p, signal, onProgress, commit);
      case 'practiceVariant':
      case 'bankVariant': {
        const existing = records(c).questions;
        const base = required(existing.find((q) => q.id === p.q), '本项目找不到该题');
        if (!Object.hasOwn(types, p.type)) throw Error('请选择变式题型');
        const counts = Object.fromEntries(Object.keys(types).map((type) => [type, Number(type === p.type)]));
        const rows = await generate(c, {
          ...questionContent(c, base, sourceConfig([base])), counts, focus: base.topic, existing,
          selection: p.selection,
        }, signal);
        return commit(() => {
          if (records(c).questions.some((q) => stemKey(q) === stemKey(rows[0]))) throw Error('题干重复，请重试');
          const id = saveQuestions(c, rows)[0];
          if (p.action === 'practiceVariant') {
            const round = start(c, '', '同考点检验 · ' + base.topic, 'variant', [id]);
            run('INSERT INTO lessons VALUES(?,?,?)', c, round, json({ topic: base.topic, started: Date.now() }));
            return { id, round };
          }
          return { id };
        });
      }
      case 'drawBank':
        return commit(() => {
          const state = records(c);
          const chosen = selectFromBank(state.questions, state.papers, state.rounds, p.counts);
          const number = state.papers.filter((paper) => paper.fromBank).length + 1;
          const title = '题库抽卷 · ' + number;
          const ids = chosen.map((q) => q.id);
          const id = savePaper(c, title, ids, sourceConfig(chosen));
          run('INSERT INTO bank_draws VALUES(?)', id);
          return p.startNow ? { id, round: start(c, id, title, p.exam ? 'exam' : 'start', ids) } : { id };
        });
      case 'generate': {
        const config = p.config;
        if (!Array.isArray(config) || !config.length)
          throw Error('请至少选择一段课程正文');
        const existing = records(c).questions;
        const rows = await generatePaper(
          p,
          {
            ...contents(c, config),
            counts: p.counts,
            onProgress,
            existing,
            selection: p.selection,
          },
          signal,
        );
        const id = commit(() =>
          savePaper(
            c,
            String(p.title || '课程测验').slice(0, 120),
            saveQuestions(c, rows),
            config,
          ),
        );
        return { id };
      }
      case 'replace': {
        const state = records(c);
        const paper = required(
          state.papers.find((r) => r.id === p.paper),
          '试卷不存在',
        );
        const q = required(
          state.questions.find((q) => q.id === p.q && paper.ids.includes(q.id)),
          '题目不在试卷中',
        );
        const content = questionContent(c, q, paper.config);
        const counts = Object.fromEntries(
          Object.keys(types).map((k) => [k, Number(k === q.type)]),
        );
        const rows = await generate(
          c,
          {
            ...content,
            sources: content.sources.filter((s) => s.key === q.source.key),
            counts,
            focus: q.topic,
            existing: state.questions,
            selection: p.selection,
          },
          signal,
        );
        return {
          id: commit(() => {
            const [id] = saveQuestions(c, rows);
            return savePaper(
              c,
              paper.title + ' · 修订',
              paper.ids.map((old) => (old === q.id ? id : old)),
              paper.config,
            );
          }),
        };
      }
      case 'exam':
      case 'start':
      case 'retry':
      case 'strengthen': {
        const state = records(c);
        const paper = p.paper ? state.papers.find(r => r.id === p.paper) : state.papers[0];
        if (p.paper || p.action === 'start' || p.action === 'exam') required(paper, '请先生成试卷');
        let ids = paper?.ids,
          title = paper?.title;
        if (p.action === 'retry') {
          ids = state.mistakes
            .filter((m) => m.pending && (!p.topic || p.topic === m.topic) && (!p.cause||one('SELECT cause FROM math_errors WHERE course=? AND q=?',c,m.id)?.cause===p.cause))
            .map((m) => m.id);
          title = '错题重练';
          if (p.smallGroup === true) {
            ids = ids.slice(0, RETRY_SIZE);
            title = RETRY_TITLE;
          }
        }
        if (p.action === 'strengthen') {
          const topic = p.topic || state.topics[0]?.topic;
          required(topic, '暂无知识点');
          title = topic + ' · 强化练习';
          const done = new Set(
            state.rounds.flatMap((r) => Object.keys(r.answers)),
          );
          ids = state.questions
            .filter((q) => q.topic === topic && !done.has(q.id))
            .map((q) => q.id)
            .slice(0, 3);
          if (!ids.length) {
            const base = required(state.questions.find(q => q.topic === topic), '本项目找不到该考点');
            const originPaper =
              state.papers.find((s) => s.ids.includes(base?.id)) || paper;
            const content = questionContent(c, base, originPaper?.config ?? sourceConfig([base]));
            const matching = new Set(
              state.questions
                .filter((q) => q.topic === topic)
                .map((q) => q.source.key),
            );
            let sources = content.sources.filter((s) => matching.has(s.key));
            if (!sources.length) sources = contents(c, sourceConfig([base])).sources;
            const rows = await generate(
              c,
              {
                ...content,
                sources,
                counts: content.samples.trim()
                  ? { single: 2, multi: 0, judge: 1, essay: 0 }
                  : { single: 2, multi: 1, judge: 0, essay: 0 },
                focus: topic,
                existing: state.questions,
                selection: p.selection,
              },
              signal,
            );
            return {
              id: commit(() =>
                start(
                  c,
                  originPaper?.id ?? '',
                  title,
                  p.action,
                  saveQuestions(c, rows),
                ),
              ),
            };
          }
        }
        return { id: start(c, paper?.id ?? '', title, p.action, ids) };
      }
      case 'topicPractice':
        return commit(() => {
          const state = records(c);
          const topic = required(coaching({ ...state, dueIds: dueQuestions(c) }).byTopic.get(p.topic), '本项目找不到该考点');
          const unfinished = state.rounds.find(r => r.mode === 'topicPractice' && r.lesson?.topic === topic.topic &&
            r.ids.some(id => r.answers[id]?.correct == null));
          if (unfinished) return { id: unfinished.id };
          const ids = topic.rows.slice(0, 3).map(q => q.id);
          const id = start(c, '', '考点练习 · ' + topic.topic, p.action, ids);
          run('INSERT INTO lessons VALUES(?,?,?)', c, id, json({ topic: topic.topic, started: Date.now() }));
          return { id };
        });
      case 'daily':
      case 'weekly':
        return commit(() => {
          const plan = coaching({ ...records(c), dueIds: dueQuestions(c) })[p.action];
          required(plan, '暂无可用的专项练习');
          if (plan.round) return { id: plan.round };
          const { ids, ...info } = plan;
          const title = (p.action === 'daily' ? '每日专项' : '每周小测') + ' · ' + info.topic;
          const id = start(c, '', title, p.action, ids);
          run('INSERT INTO lessons VALUES(?,?,?)', c, id, json({ ...info, started: Date.now() }));
          return { id };
        });
      case 'hint':
        return commit(() => {
          const row = one("SELECT ids FROM rounds WHERE course=? AND id=? AND mode='daily'", c, p.round);
          const ids = row ? JSON.parse(row.ids) : [];
          const answers = new Map(all('SELECT q,correct FROM answers WHERE round=?', p.round).map(a => [a.q, a.correct]));
          const current = ids.find(id => answers.get(id) == null);
          if (!current || p.q !== current || answers.has(current)) throw Error('仅可为当前未提交的专项题记录提示');
          const note = one('SELECT steps,manual FROM practice_notes WHERE round=? AND q=?', p.round, current);
          const { steps = 0, manual = 0 } = note || {};
          if (p.manual !== true) {
            if (current === ids.at(-1)) throw Error('独立检验不提供提示');
            const q = JSON.parse(one('SELECT data FROM questions WHERE course=? AND id=?', c, current).data);
            if (steps >= prompts(q).length) throw Error('已看完所有提示');
          }
          const help = { steps: steps + Number(p.manual !== true), manual: manual + Number(p.manual === true) };
          run('INSERT OR REPLACE INTO practice_notes(course,round,q,steps,manual) VALUES(?,?,?,?,?)',
            c, p.round, current, help.steps, help.manual);
          return help;
        });
      case 'toggleBookmark': {
        required(one('SELECT id FROM questions WHERE id=? AND course=?', p.q, c), '题目不存在');
        return commit(() => {
          const exists = one('SELECT 1 FROM bookmarks WHERE course=? AND q=?', c, p.q);
          if (exists) {
            run('DELETE FROM bookmarks WHERE course=? AND q=?', c, p.q);
            return { bookmarked: false };
          }
          run('INSERT INTO bookmarks VALUES(?,?,?)', c, p.q, Date.now());
          return { bookmarked: true };
        });
      }
      case 'dueReview': {
        const ids = all(
          'SELECT q FROM review_schedule WHERE course=? AND due_at<=? ORDER BY due_at ASC LIMIT 15',
          c,
          Date.now(),
        ).map((r) => r.q);
        if (!ids.length) throw Error('今日暂无到期复习的题目');
        const paper = records(c).papers[0];
        return { id: start(c, paper?.id ?? '', '今日到期复习', 'retry', ids) };
      }
      case 'bookmarkRetry': {
        const ids = all('SELECT q FROM bookmarks WHERE course=? ORDER BY created_at DESC', c).map((r) => r.q);
        if (!ids.length) throw Error('暂无已收藏的题目');
        const paper = records(c).papers[0];
        return { id: start(c, paper?.id ?? '', '收藏题练习', 'retry', ids) };
      }
      case 'saveExam':
      case 'handIn':
        return commit(() => {
          const round = required(one("SELECT ids FROM rounds WHERE id=? AND course=? AND mode='exam'", p.round, c), '考试不存在');
          const ids = JSON.parse(round.ids);
          const draft = one('SELECT * FROM exam_drafts WHERE round=? AND course=?', p.round, c);
          if (!draft) {
            if (p.action === 'handIn') return { submitted: true };
            throw Error('试卷已提交，不能再改答');
          }
          if (draft.revision !== p.revision) throw Error('作答已在其他窗口更新，请刷新后继续');
          if (p.action === 'saveExam') {
            if (!Number.isInteger(p.position) || !ids[p.position] || !p.values ||
                typeof p.values !== 'object' || Array.isArray(p.values)) throw Error('答题卡无效');
            const previous = JSON.parse(draft.entries);
            for (const [id, value] of Object.entries(p.values)) {
              if (!ids.includes(id)) throw Error('题目不在本场考试中');
              if (json(value) !== json(previous[id])) {
                const q = JSON.parse(one('SELECT data FROM questions WHERE id=? AND course=?', id, c).data);
                validateResponse(q, value);
              }
            }
            run('UPDATE exam_drafts SET entries=?,position=?,revision=revision+1 WHERE round=?',
              json(p.values), p.position, p.round);
            return { revision: draft.revision + 1 };
          }
          const values = JSON.parse(draft.entries);
          if (ids.some(id => !Object.hasOwn(values, id)) && p.allowBlanks !== true)
            throw Error('还有未作答的题，请确认后交卷');
          for (const id of ids) {
            const q = JSON.parse(one('SELECT data FROM questions WHERE id=? AND course=?', id, c).data);
            const empty = q.type === 'essay' || q.type === 'fill' ? '' : [];
            recordAnswer(c, p.round, q, values[id] ?? empty, !Object.hasOwn(values, id));
          }
          run('DELETE FROM exam_drafts WHERE round=?', p.round);
          return { submitted: true };
        });
      case 'submit':
      case 'self':
        return commit(() => {
          const r = required(
            one('SELECT ids,mode FROM rounds WHERE id=? AND course=?', p.round, c),
            '练习不存在',
          );
          if (r.mode === 'exam' && p.action === 'submit') throw Error('考试请整卷提交');
          if (!JSON.parse(r.ids).includes(p.q))
            throw Error('题目不在本轮练习中');
          const q = JSON.parse(
            one('SELECT data FROM questions WHERE id=? AND course=?', p.q, c)
              .data,
          );
          const saved = one(
            'SELECT correct FROM answers WHERE round=? AND q=?',
            p.round,
            p.q,
          );
          function receipt() {
            const a = one(
              'SELECT a.*, n.at,n.steps+n.manual AS hints FROM answers a LEFT JOIN practice_notes n ON n.round=a.round AND n.q=a.q WHERE a.round=? AND a.q=?',
              p.round,
              p.q,
            );
            return {
              dueIds: dueQuestions(c),
              seq: a.seq, at: a.at, hints: a.hints || 0,
              value: JSON.parse(a.value),
              correct: a.correct === null ? null : !!a.correct,
              checks: JSON.parse(a.checks ?? 'null'),
            };
          }
          if (p.action === 'submit') {
            if (saved) return receipt();
            recordAnswer(c, p.round, q, p.value);
          } else {
            if (q.type !== 'essay' || !saved) throw Error('请先提交作答');
            if (saved.correct !== null) return receipt();
            if (
              !Array.isArray(p.checks) ||
              p.checks.length !== q.rubric.length ||
              !p.checks.every((v) => typeof v === 'boolean')
            )
              throw Error('请完成要点自评');
            const allChecked = p.checks.every(Boolean);
            run(
              'UPDATE answers SET correct=?,checks=? WHERE round=? AND q=?',
              Number(allChecked),
              json(p.checks),
              p.round,
              p.q,
            );
            updateSchedule(c, p.round, q.id, allChecked);
          }
          return receipt();
        });
      default:
        throw Error('操作不存在');
    }
  }
  const bot = examProvider(ctx, { db, course, transaction, putOriginal, version, contents, saveQuestions, savePaper });
  return { dispatch, bot, close: () => db.close() };
}
