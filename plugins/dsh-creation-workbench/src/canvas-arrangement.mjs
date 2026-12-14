const GAP = 48;
const LIMIT = 1_000_000;

const readingOrder = (a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id);
const natural = new Intl.Collator('zh-Hans', { numeric: true, sensitivity: 'base' });

function titleKey(title) {
  const text = (title || '').normalize('NFKC').trim().toUpperCase();
  // 可见标题常带片名和括号。避免把文件扩展名或长单词的一部分当成序列。
  const code = /(?:^|[^A-Z0-9.])([A-Z]{1,8})[\s_-]*(\d+)(?![A-Z0-9])/.exec(text);
  if (code) return { series: code[1], number: code[2], text };
  const numbered = /^(?:第\s*)?(\d+)(?=$|[\s._、:-]|[章节集幕页])/.exec(text);
  if (numbered) return { series: '', number: numbered[1], text };
  const subject = /^[《【「]([^》】」]+)[》】」]/u.exec(text)?.[1] ?? text.split(/[|·:/—–_【(「《-]|\s+/u, 1)[0];
  const stem = subject.replace(/(?:分镜|脚本|文案|海报|封面|成片|配音|字幕|草稿|终稿)$/u, '');
  return { text, topic: stem.length >= 2 && !/^(参考|素材|图片|文本|视频|未命名|新建)$/.test(stem) ? stem : text };
}

function compareCodes(a, b) {
  return natural.compare(a.series, b.series) || natural.compare(a.number, b.number) || natural.compare(a.text, b.text);
}

// 只在同一个来源组里比较标题。没有明确线索时，以组首次出现的位置为准。
function orderedGroups(blocks) {
  if (blocks.length < 2) return [blocks];
  const ordered = [...blocks].sort(readingOrder);
  const numbered = [], tasks = new Map(), rest = [];
  for (const card of ordered) {
    const key = titleKey(card.title);
    if (key.number) numbered.push({ card, key });
    else {
      if (card.taskId) {
        if (!tasks.has(card.taskId)) tasks.set(card.taskId, []);
        tasks.get(card.taskId).push(card);
      }
      rest.push({ card, topic: key.topic });
    }
  }
  numbered.sort((a, b) => compareCodes(a.key, b.key));
  const result = [];
  let series;
  for (const { card, key } of numbered) {
    if (series !== key.series) {
      series = key.series;
      result.push([]);
    }
    result.at(-1).push(card);
  }
  for (const task of tasks.values()) if (task.length > 1) {
    task.sort((a, b) => natural.compare(a.outputType || '', b.outputType || '') || natural.compare(a.title || '', b.title || ''));
    result.push(task);
  }
  const topics = new Map();
  for (const { card, topic } of rest) {
    if (tasks.get(card.taskId)?.length > 1) continue;
    const key = topic || card;
    if (!topics.has(key)) topics.set(key, []);
    topics.get(key).push(card);
  }
  for (const cards of topics.values()) result.push(cards);
  return result;
}

function gridRows(groups, columns) {
  const rows = [];
  for (const group of groups) {
    // 一行放得下的系列整组换行，避免把相邻卡拆到两行的首尾。
    let row = rows.at(-1);
    if (row && row.cards.length + group.length > columns) row = undefined;
    for (const card of group) {
      if (!row || row.cards.length === columns) {
        row = { cards: [], height: 0, width: -GAP };
        rows.push(row);
      }
      row.cards.push(card);
      row.height = Math.max(row.height, card.height);
      row.width += card.width + GAP;
    }
  }
  return rows;
}

function arrangeGrid(blocks, fixed, origin) {
  if (!blocks.length) return new Map();
  const rows = gridRows(orderedGroups(blocks), Math.min(8, Math.ceil(Math.sqrt(blocks.length))));
  const width = Math.max(...rows.map(row => row.width));
  const height = rows.reduce((total, row) => total + row.height + GAP, -GAP);
  const left = origin?.x ?? Math.max(-LIMIT, Math.min(...blocks.map(card => card.x), LIMIT - width));
  let y = origin?.y ?? Math.max(-LIMIT, Math.min(...blocks.map(card => card.y), LIMIT - height));
  const obstacles = [...fixed].sort((a, b) => a.x - b.x);
  const positions = new Map();
  for (const row of rows) {
    const nearby = obstacles.filter(box => box.y < y + row.height + GAP && box.y + box.height + GAP > y);
    let x = left;
    for (const card of row.cards) {
      for (const box of nearby) {
        if (box.y < y + card.height + GAP && x < box.x + box.width + GAP && x + card.width + GAP > box.x) {
          x = box.x + box.width + GAP;
        }
      }
      if (x + card.width > LIMIT || y + card.height > LIMIT) throw new Error('排版超出画布坐标范围，请缩小分组跨度后重试。');
      positions.set(card.id, { x, y });
      x += card.width + GAP;
    }
    y += row.height + GAP;
  }
  return positions;
}


// Cyclic references stay together; the condensation graph still has a usable hierarchy.
function sourceRanks(nodes, edges) {
  const next = new Map(nodes.map(node => [node.id, []]));
  for (const edge of edges) next.get(edge.source).push(edge.target);
  const index = new Map(), low = new Map(), stack = [], active = new Set(), groups = [];
  function visit(id) {
    index.set(id, index.size); low.set(id, index.get(id)); stack.push(id); active.add(id);
    for (const child of next.get(id)) {
      if (!index.has(child)) { visit(child); low.set(id, Math.min(low.get(id), low.get(child))); }
      else if (active.has(child)) low.set(id, Math.min(low.get(id), index.get(child)));
    }
    if (low.get(id) === index.get(id)) {
      const group = []; let member;
      do { member = stack.pop(); active.delete(member); group.push(member); } while (member !== id);
      groups.push(group);
    }
  }
  for (const node of nodes) if (!index.has(node.id)) visit(node.id);
  const owner = new Map(groups.flatMap((group, n) => group.map(id => [id, n])));
  const children = groups.map(() => new Set()), incoming = groups.map(() => 0), ranks = groups.map(() => 0);
  for (const edge of edges) {
    const from = owner.get(edge.source), to = owner.get(edge.target);
    if (from !== to && !children[from].has(to)) { children[from].add(to); incoming[to]++; }
  }
  const queue = incoming.flatMap((count, n) => count === 0 ? [n] : []);
  for (let i = 0; i < queue.length; i++) for (const child of children[queue[i]]) {
    ranks[child] = Math.max(ranks[child], ranks[queue[i]] + 1);
    if (--incoming[child] === 0) queue.push(child);
  }
  return new Map(nodes.map(node => [node.id, ranks[owner.get(node.id)]]));
}

function relatedFamilies(blocks, edges) {
  const byId = new Map(blocks.map(block => [block.id, block]));
  const neighbors = new Map(blocks.map(block => [block.id, []]));
  for (const edge of edges) { neighbors.get(edge.source).push(edge.target); neighbors.get(edge.target).push(edge.source); }
  const outgoing = new Map(blocks.map(block => [block.id, []]));
  for (const edge of edges) outgoing.get(edge.source).push(edge);
  const visited = new Set(), families = [];
  for (const block of [...blocks].sort(readingOrder)) {
    if (visited.has(block.id)) continue;
    const ids = [block.id]; visited.add(block.id);
    for (let i = 0; i < ids.length; i++) for (const id of neighbors.get(ids[i])) if (!visited.has(id)) { visited.add(id); ids.push(id); }
    const nodes = ids.map(id => byId.get(id));
    const relations = ids.flatMap(id => outgoing.get(id));
    const sources = relations.filter(edge => edge.provenance);
    const ranks = sourceRanks(nodes, sources.length ? sources : relations);
    // Manual links group related notes without reversing or flattening source levels.
    if (sources.length) {
      const ranked = new Set(sources.flatMap(edge => [edge.source, edge.target])), queue = [...ranked].sort();
      for (let i = 0; i < queue.length; i++) for (const id of neighbors.get(queue[i])) if (!ranked.has(id)) {
        ranks.set(id, ranks.get(queue[i])); ranked.add(id); queue.push(id);
      }
    }
    const layers = [];
    for (const node of nodes) (layers[ranks.get(node.id)] ||= []).push(node);
    const parents = new Map(), children = new Map();
    for (const { source, target } of sources.length ? sources : relations) {
      if (ranks.get(source) >= ranks.get(target)) continue;
      if (!parents.has(target)) parents.set(target, new Set());
      if (!children.has(source)) children.set(source, new Set());
      parents.get(target).add(source);
      children.get(source).add(target);
    }
    families.push({ nodes, parents, children, layers });
  }
  return families;
}

export function arrangeCardBlocks(blocks, fixed, relations = []) {
  const known = new Set(blocks.map(block => block.id));
  const edges = relations.filter(edge => edge.source !== edge.target && known.has(edge.source) && known.has(edge.target));
  if (!edges.length) return arrangeGrid(blocks, fixed);
  const byId = new Map(blocks.map(node => [node.id, node]));
  const families = relatedFamilies(blocks, edges);
  const isolated = families.filter(family => family.nodes.length === 1).map(family => family.nodes[0]);
  // 整条链以最上游的编号为排序线索，不拆散链上的任意一张卡。
  const groups = families.filter(family => family.nodes.length > 1).map(family => {
    const first = family.nodes[0];
    // 同层可能有多个编号，取最小编号，避免再次排版时更换整组排序依据。
    let code;
    for (const layer of family.layers) {
      for (const node of layer) {
        const key = titleKey(node.title);
        if (key.number && (!code || compareCodes(key, code) < 0)) code = key;
      }
      if (code) break;
    }
    const title = code?.text ?? (family.layers[0].length === 1 ? family.layers[0][0].title : undefined);
    return { id: first.id, x: first.x, y: first.y, title, family };
  });
  const connected = orderedGroups(groups).flat().map(item => item.family);
  const spans = connected.map(family => family.layers.reduce((width, layer) =>
    width + Math.max(...layer.map(node => node.width)) + 80, -80));
  if (isolated.length) spans.push(Math.max(...isolated.map(node => node.width)) * Math.min(8, Math.ceil(Math.sqrt(isolated.length))) + GAP * 7);
  const span = Math.max(...spans);
  if (span > 2 * LIMIT || blocks.some(node => node.width > 2 * LIMIT || node.height > 2 * LIMIT)) throw new Error('排版超出画布坐标范围，请缩小分组跨度后重试。');
  const left = Math.max(-LIMIT, Math.min(...blocks.map(node => node.x), LIMIT - span));
  const totalHeight = blocks.reduce((height, node) => height + node.height + GAP * 2, 0);
  let top = Math.max(-LIMIT, Math.min(...blocks.map(node => node.y), LIMIT - totalHeight));
  const positions = new Map(), obstacles = [...fixed].sort((a, b) => (a.y + a.height) - (b.y + b.height));
  const place = (node, x, y) => {
    if (y + node.height > LIMIT || x + node.width > LIMIT) throw new Error('排版超出画布坐标范围，请缩小分组跨度后重试。');
    positions.set(node.id, { x, y });
    return y + node.height + GAP;
  };
  for (const family of connected) {
    // 先使用组内坐标，避免多来源取平均时受画布原点和浮点误差影响。
    let x = left;
    for (const layer of family.layers) {
      // 同一来源集合只算一次锚点。手工回连和同层循环不参与纵向排序。
      const branches = new Map();
      for (const node of layer) {
        const parents = [...(family.parents.get(node.id) || [])].sort();
        const key = JSON.stringify(parents);
        if (!branches.has(key)) {
          const center = parents.length ? parents.reduce((sum, id) =>
            sum + positions.get(id).y + byId.get(id).height / 2, 0) / parents.length : 0;
          branches.set(key, { key, center, cards: [] });
        }
        branches.get(key).cards.push(node);
      }
      let y = 0;
      layer.length = 0;
      for (const branch of [...branches.values()].sort((a, b) => a.center - b.center || a.key.localeCompare(b.key))) {
        const siblings = orderedGroups(branch.cards).flat();
        const height = siblings.reduce((sum, node) => sum + node.height + GAP, -GAP);
        y = Math.max(y, branch.center - height / 2);
        for (const node of siblings) {
          layer.push(node);
          y = place(node, x, y);
        }
      }
      x += Math.max(...layer.map(node => node.width)) + 80;
    }
    // 从右向左对齐父卡和它自己的成果，避免同层其他分支拉偏位置。
    for (let level = family.layers.length - 2; level >= 0; level--) {
      let y = 0;
      for (const node of family.layers[level]) {
        const children = family.children.get(node.id);
        let desired = positions.get(node.id).y;
        if (children) {
          let start = Infinity, end = -Infinity;
          for (const id of children) {
            const childY = positions.get(id).y;
            start = Math.min(start, childY);
            end = Math.max(end, childY + byId.get(id).height);
          }
          desired = (start + end - node.height) / 2;
        }
        y = place(node, positions.get(node.id).x, Math.max(y, desired));
      }
    }
    const startY = Math.min(...family.nodes.map(node => positions.get(node.id).y));
    // 先确定首行可用的起点，避免再次排版时因白板改变整组的起点。
    const firstRow = family.nodes.filter(node => positions.get(node.id).y === startY);
    let anchor = top;
    for (const box of obstacles) {
      if (anchor >= box.y + box.height + GAP) continue;
      if (firstRow.some(node => {
        const { x } = positions.get(node.id);
        return x < box.x + box.width + GAP && x + node.width + GAP > box.x && anchor + node.height + GAP > box.y;
      })) anchor = box.y + box.height + GAP;
    }
    for (const node of family.nodes) {
      const { x, y } = positions.get(node.id);
      place(node, x, anchor + (y - startY));
    }
    // 分支对齐后再避让。从发生碰撞的行起一起下移，保持各列顺序和左右配对。
    for (const box of obstacles) {
      if (box.y + box.height + GAP <= anchor) continue;
      let from = Infinity;
      for (const node of family.nodes) {
        const { x, y } = positions.get(node.id);
        if (x < box.x + box.width + GAP && x + node.width + GAP > box.x
          && y < box.y + box.height + GAP && y + node.height + GAP > box.y) from = Math.min(from, y);
      }
      if (from === Infinity) continue;
      for (const node of family.nodes) {
        const { x, y } = positions.get(node.id);
        if (y >= from) place(node, x, box.y + box.height + GAP + (y - from));
      }
    }
    top = Math.max(...family.nodes.map(node => positions.get(node.id).y + node.height)) + GAP * 2;
  }
  if (isolated.length) {
    for (const [id, position] of arrangeGrid(isolated, fixed, { x: left, y: top })) positions.set(id, position);
  }
  return positions;
}
