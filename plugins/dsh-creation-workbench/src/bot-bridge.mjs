import { createHash } from 'node:crypto';
import { projectAssistants } from './project-assistants.mjs';
import { validateArtifact } from './artifact-validation.mjs';
import { inspectMaterialImport } from './material-import.mjs';
import { checkTemplate, deckProcess, templates } from './bot-deck.mjs';
import { basename, join, isAbsolute } from 'node:path';
import { mkdirSync, realpathSync } from 'node:fs';
import { outcomeFormat } from './outcomes.mjs';
import manifest from '../package.json' with { type: 'json' };
import { cardDisplayTitle, cardFormat } from './card-capabilities.mjs';

function createIn(parent, name, canvas) {
  if (
    typeof parent !== 'string' ||
    !isAbsolute(parent) ||
    parent.length > 4096 ||
    parent.includes('\0')
  )
    throw Error('请选择有效的存放位置')
  if (
    typeof name !== 'string' ||
    !name ||
    name !== name.trim() ||
    name.length > 80 ||
    /^[.]|[\\/:*?"<>|\x00-\x1f]|[.]$/.test(name) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)
  )
    throw Error('请输入有效的工作区名称')
  let path
  try {
    path = join(realpathSync(parent), name)
    mkdirSync(path, { mode: 0o700 })
  } catch (e) {
    if (e.code === 'EEXIST') throw Error('此位置已存在同名文件或文件夹，请换个名称')
    throw Error('无法新建文件夹，请检查存放位置和写入权限')
  }
  try {
    return canvas.registerSpace({ path })
  } catch (e) {
    throw Error('文件夹已创建，工作区登记失败。请通过「选择本地文件夹」重新打开。' + e.message)
  }
}

// 只接受已登记项目和画布的标识。读取时不调用 projects.open 或切换活动项目。
export function destination(projects, { projectId, canvasId }) {
  if (!projectId || !canvasId) throw Error('请指定创作项目与画布');
  const service = projects.get(projectId);
  const canvas = service.store.getCanvasTitle(canvasId);
  if (!canvas) throw Error('此画布已不存在，请重新选择');
  return { service, canvas };
}

function describeHead(node) {
  const sourceRef = node.sourceId || node.id;
  if (!/^(material|outline|artifact):/.test(sourceRef)) return null;
  const type = cardFormat(node);
  if (!['pptx', 'text', 'document'].includes(type)) return null;
  const card = node.outputCard;
  const versions = card?.versions || [{ id: 'legacy-v1:' + sourceRef, number: 1, primaryRef: sourceRef }];
  return {
    nodeId: node.id,
    title: cardDisplayTitle(node),
    type,
    cardId: card?.id || 'legacy:' + sourceRef,
    headVersionId: card?.latestVersionId || versions[0].id,
    versions: versions.map(({ id, number }) => ({ versionId: id, number })),
  };
}

// 仅缓存卡片定位信息。当前连接的写入和其他连接的提交分别由 SQLite 两个计数覆盖。
const directories = new WeakMap();
const inspected = new WeakMap();
function directory(service, id) {
  const db = service.store.db;
  let cache = directories.get(service);
  if (!cache || cache.db !== db) {
    const own = db.prepare('SELECT total_changes() AS count');
    const external = db.prepare('PRAGMA data_version');
    cache = { db, stamp: () => external.get().data_version + ':' + own.get().count };
    directories.set(service, cache);
  }
  const stamp = db.isTransaction ? null : cache.stamp();
  if (stamp && cache.board?.stamp === stamp && cache.board.id === id) return cache.board;
  const nodes = new Map();
  for (const node of service.canvas.getBoard(id, { catalogOnly: true }).nodes) {
    const head = describeHead(node);
    if (!head) continue;
    // 复用已过滤回收站的目录投影。只保存版本定位信息，正文和文件哈希仍每次核对。
    const card = node.outputCard;
    const current = card?.versions?.find((v) => v.id === head.headVersionId);
    const exact = current && current.id === card.versionId && current.number === card.number &&
      current.primaryRef === node.sourceId && current.primaryRef?.startsWith('artifact:');
    nodes.set(node.id, {
      head,
      node: { id: node.id, position: node.position, pendingGeneration: !!node.pendingGeneration },
      latest: exact ? {
        version: { id: current.id, number: current.number, primaryRef: current.primaryRef },
        type: head.type, contentHash: node.sourceHash,
      } : null,
    });
  }
  const board = {
    id,
    nodes,
    stamp,
    versions: new Map(),
    check() {
      if (stamp && stamp !== cache.stamp()) throw Error('读取时画布内容已变化，请重新选择');
    },
  };
  board.check();
  if (stamp) cache.board = board;
  return board;
}

function descriptor(service, board, ref) {
  const key = JSON.stringify([ref.cardId, ref.versionId]);
  let value = board.versions.get(key);
  if (!value) {
    const { version, node } = service.cards.describe({
      requirementId: ref.canvasId,
      cardId: ref.cardId,
      versionId: ref.versionId,
    });
    value = { version, type: cardFormat(node), contentHash: node.sourceHash };
    if (board.versions.size >= 128) board.versions.delete(board.versions.keys().next().value);
    board.versions.set(key, value);
  }
  return value;
}

// 文件存储已逐字节核对登记哈希。直接保留同一次读取的验证记录，避免再打开文件查询回执。
function readVersion(service, requirementId, sourceRef, hash) {
  if (!sourceRef.startsWith('artifact:')) return service.outcomes.read({ requirementId, sourceRef, hash });
  const { artifact, bytes } = service.tasks.files.read(sourceRef.slice(9), { includeDelivery: false });
  if (artifact.requirementId !== requirementId) throw Error('成果文件不属于当前画布。');
  if (hash && hash !== artifact.hash) throw Error('成果文件版本已变化，请重新选择。');
  return { artifact, bytes, hash: artifact.hash, title: artifact.title, format: outcomeFormat(artifact.path) };
}

export function resolveCard(projects, ref, { latest = false } = {}) {
  const { service } = destination(projects, ref);
  const requirementId = ref.canvasId;
  const board = directory(service, requirementId);
  const { node, head: current, latest: projected } = board.nodes.get(ref.nodeId) || {};
  if (!current || current.cardId !== ref.cardId || !ref.versionId) throw Error('卡片不在目标画布，请重新选择');
  if (latest && current.headVersionId !== ref.versionId) throw Error('已有新版本，请核对后再追加');
  const { version, type, contentHash } = projected?.version.id === ref.versionId
    ? projected : descriptor(service, board, ref);
  const sourceRef = version.primaryRef;
  if (ref.sourceRef && ref.sourceRef !== sourceRef) throw Error('卡片来源已变化');
  const file = readVersion(service, requirementId, sourceRef, ref.hash);
  board.check();
  const source = {
    projectId: ref.projectId,
    canvasId: requirementId,
    nodeId: node.id,
    cardId: current.cardId,
    title: current.title || file.title,
    versionId: version.id,
    number: version.number,
    headVersionId: current.headVersionId,
    type,
    sourceRef,
    hash: file.hash,
  };
  return {
    service,
    file,
    source,
    node: { ...node, position: node.position && { ...node.position } },
    contentHash,
  };
}

export function canvasProvider(projects) {
  return {
    id: 'wtt-creation-workbench',
    version: manifest.version,
    api: 1,
    view: ['projectId', 'canvasId', 'nodeId', 'versionId', 'assistantDraft'],
    settings: { templates, editable: true },
    checksBaseVersion: true,
    actions: {
      catalog: { access: 'read', args: ['projectId', 'canvasId'], returns: 'projects, canvases, cards' },
      prepareDeck: {
        access: 'read',
        args: ['operationId', 'target', 'draft'],
        returns: 'pages, template, editable',
      },
      publish: {
        access: 'confirm',
        args: ['operationId', 'target', 'source', 'revise', 'draft'],
        returns: 'source, validation',
      },
      receipt: { access: 'read', args: ['operationId', 'target'], returns: 'source, validation' },
      read: {
        access: 'read',
        args: ['projectId', 'canvasId', 'nodeId', 'cardId', 'versionId', 'hash'],
        returns: 'source, text, pages',
      },
    },
    projects: () => projects.list().projects.map(({ id, path }) => ({ id, name: basename(path), path })),
    defaultProject: () => projects.defaultProjectId,
    registerSpaceAt(parent, name) {
      const projectId = createIn(parent, name, this);
      projects.get(projectId).store.ensureDefaultCanvas();
      return projectId;
    },
    registerSpace({ name, path }) {
      if (name) {
        if (typeof name !== 'string' || name.length > 80 || /[/\\]|^\./.test(name)) throw Error('请输入有效的工作区名称');
        const root = projects.get(projects.defaultProjectId);
        const dir = root.projectFiles.create({ name, kind: 'folder' });
        path = root.projectFiles.resolve(dir.path, { directory: true });
      }
      const record = projects.open(path, { activate: false });
      if (name) projects.get(record.id).store.ensureDefaultCanvas();
      return record.id;
    },
    canvases(projectId) {
      if (!projectId) throw Error('请先选择创作项目');
      return projects.get(projectId).store.listCanvasTitles();
    },
    // 仅向宿主内的 Bot 提供当前项目的有效分工，不开放设置写入或项目授权。
    assistants(target) {
      const { service } = destination(projects, target);
      const { assistants, revision } = projectAssistants({
        service, db: service.store.db,
        host: { assistantFile: projects.registryFile && projects.registryFile + '.assistants.sqlite' },
      });
      return { assistants, revision };
    },
    cards(target) {
      const { service } = destination(projects, target);
      return Array.from(directory(service, target.canvasId).nodes.values(), ({ head }) => ({
        ...head,
        versions: head.versions.map((v) => ({ ...v })),
      }));
    },
    check(target) {
      const { canvas } = destination(projects, target);
      return { projectId: target.projectId, canvasId: canvas.id, title: canvas.title };
    },
    verify(ref) {
      return resolveCard(projects, ref).source;
    },
    checkTemplate(target, template, signal) {
      return checkTemplate(destination(projects, target).service, template, signal);
    },
    prepareDeck(request, signal) {
      return prepareDeck(projects, request, signal);
    },
    discardDeck(target, id) {
      discard(projects.get(target.projectId), id);
    },
    receipt(request) {
      return receipt(projects, request);
    },
    publish(request, guard, signal) {
      return publish(projects, request, guard, signal);
    },
    async read(ref, signal) {
      signal?.throwIfAborted();
      const { service, source, file } = resolveCard(projects, ref);
      if (file.format === 'pptx') {
        const cache = inspected.get(service) || new Map();
        inspected.set(service, cache);
        let value = cache.get(source.hash),
          current = source;
        if (!value) {
          const output = await deckProcess(service, 'inspect', file.bytes, signal);
          signal?.throwIfAborted();
          const resolved = resolveCard(projects, source);
          if (resolved.service !== service) throw Error('项目已重新打开，请重试');
          current = resolved.source;
          const pages = JSON.parse(output.toString('utf8'));
          value = { pages, text: pages.map((p) => '第 ' + p.page + ' 页\n' + p.text).join('\n\n') };
          if (output.length <= 512 * 1024) {
            if (cache.size >= 4) cache.delete(cache.keys().next().value);
            cache.set(source.hash, value);
          }
        }
        return { source: current, pages: value.pages.map((p) => ({ ...p })), text: value.text };
      }
      const { content } = service.canvas.resolveTextSource(ref.canvasId, source.sourceRef);
      if (!content.trim()) throw Error('所选卡片没有可用正文');
      return { source, text: content };
    },
  };
}

const operation = 'wtt-bot-publish';
function fingerprint(request) {
  return createHash('sha256').update(JSON.stringify(request)).digest('hex');
}

function receipt(projects, request) {
  const { target } = request;
  const { service } = destination(projects, target);
  const record = service.cardFiles.replay(request, operation, fingerprint(request));
  if (!record) return null;
  const {
    source,
    file: { artifact },
  } = resolveCard(projects, { ...target, ...record });
  if (
    !artifact ||
    record.sourceId !== source.sourceRef ||
    artifact.hash !== source.hash ||
    artifact.validation?.handoff?.operationId !== request.operationId
  )
    throw Error('工作台回执与实际文件不一致，请核对成果');
  return {
    source,
    validation: {
      editable: artifact.validation.editability?.ok === true,
      pages: artifact.validation.pages,
      template: artifact.validation.handoff.template,
      hash: source.hash,
      operationId: request.operationId,
    },
  };
}

// 预览只在临时目录核验，未确认前不在项目留下文件、画布卡片或任务。
const staged = new WeakMap();
function discard(service, id) {
  const cache = staged.get(service);
  const entry = cache?.get(id);
  if (entry) {
    clearTimeout(entry.timer);
    cache.delete(id);
  }
}
async function render(service, draft, signal) {
  signal?.throwIfAborted();
  const type = draft.kind === 'lesson' ? 'pptx' : 'text';
  const title = draft.title?.trim();
  if (!title || title.length > 80 || /[\x00-\x1f]/.test(title)) throw Error('请指定简明的作品标题');
  let bytes;
  if (type === 'pptx') {
    if (!draft.editable || !Array.isArray(draft.pages) || draft.pages.length < 2 || draft.pages.length > 16)
      throw Error('请提交 2 至 16 页可编辑课件');
    if (!templates.includes(draft.template)) throw Error('工作台缺少指定模板版本');
    bytes = await deckProcess(service, 'render', Buffer.from(JSON.stringify(draft)), signal);
  } else {
    if (typeof draft.markdown !== 'string' || !draft.markdown.trim()) throw Error('正文不能为空');
    bytes = Buffer.from(draft.markdown);
  }
  const filename = title.replace(/[\\/:*?"<>|]/g, '_') + (type === 'pptx' ? '.pptx' : '.md');
  const metadata = inspectMaterialImport({ filename, bytes });
  const validated = await validateArtifact(type, metadata.safeName, bytes, {
    pythonExecutable: service.python,
    pptSkillDir: service.pptSkillDir,
    botTemplate: type === 'pptx' ? draft.template : undefined,
  });
  if (
    type === 'pptx' &&
    (!validated.validation.editability?.ok || validated.validation.pages !== draft.pages.length)
  )
    throw Error('课件页数或可编辑性核验失败');
  signal?.throwIfAborted();
  return { type, title, bytes, metadata, validated };
}

async function prepareDeck(projects, request, signal) {
  const { operationId: id, target, draft } = request;
  if (!id || draft.kind !== 'lesson') throw Error('只支持有任务编号的课件预览');
  const { service } = destination(projects, target);
  const hash = fingerprint(request);
  const content = await render(service, draft, signal);
  if (destination(projects, target).service !== service || hash !== fingerprint(request))
    throw Error('预览请求已变化');
  const cache = staged.get(service) || new Map();
  staged.set(service, cache);
  discard(service, id);
  if (content.bytes.length <= 4 * 1024 * 1024) {
    if (cache.size >= 4) discard(service, cache.keys().next().value);
    const timer = setTimeout(() => discard(service, id), 10 * 60 * 1000);
    timer.unref();
    cache.set(id, { fingerprint: hash, content, timer });
  }
  return { template: draft.template, editable: true, pages: content.validated.validation.pages };
}

async function publish(projects, request, guard, signal) {
  const { target, source, revise, draft, operationId } = request;
  const { service } = destination(projects, target);
  const old = receipt(projects, request);
  if (old) return old;
  if (typeof guard !== 'function') throw Error('需要用户确认并复核交接权限');
  if (!['lesson', 'writer'].includes(draft.kind)) throw Error('工作台不支持这种交接类型');
  if (source && (source.canvasId !== target.canvasId || source.projectId !== target.projectId))
    throw Error('原稿不在目标项目与画布中');
  if (revise && !source) throw Error('追加版本前请指定基准卡片');
  const requirementId = target.canvasId;
  const hash = fingerprint(request);
  const cached = staged.get(service)?.get(operationId);
  const { type, title, bytes, metadata, validated } =
    cached?.fingerprint === hash ? cached.content : await render(service, draft, signal);
  discard(service, operationId);
  await guard();
  signal?.throwIfAborted();
  if (hash !== fingerprint(request)) throw Error('确认期间交付内容已变化');
  const handoff = { operationId, template: draft.template, source, origin: 'wtt-bot' };
  service.cardFiles.register({
    input: { operationId, requirementId },
    type,
    title,
    metadata,
    validated,
    bytes,
    fingerprint: fingerprint(request),
    operation,
    handoff,
    prepare: () => {
      if (destination(projects, target).service !== service) throw Error('创作项目已经改变');
      const origin = source ? resolveCard(projects, source, { latest: revise }) : null;
      if (revise && (origin.source.type !== type || origin.node.pendingGeneration))
        throw Error('请等待原任务完成，并选择相同类型的版本');
      const generation = revise
        ? { mode: 'revise', cardId: source.cardId, baseVersionId: source.versionId }
        : { mode: 'new' };
      const plan = service.cards.prepare({ requirementId, outputType: type, instruction: title, generation });
      const sources = origin
        ? [{ cardId: source.sourceRef, hash: origin.contentHash || source.hash, title: source.title }]
        : [];
      return {
        plan,
        sources,
        nodeId: revise ? origin.node.id : undefined,
        position: revise ? origin.node.position : undefined,
      };
    },
  });
  return receipt(projects, request);
}
