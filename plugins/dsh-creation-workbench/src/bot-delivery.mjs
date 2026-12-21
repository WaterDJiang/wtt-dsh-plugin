// 委托协议 v2。槽位由业务服务确定。模型只补任务说明、名称和已登记的分工。
const kinds = { 剧本: 'script', 分镜: 'storyboard', 视频提示词: 'video_prompt', 资产卡: 'assets' };
export const labels = Object.fromEntries(Object.entries(kinds).map(([label, id]) => [id, label]));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function scopeError(text) {
  return Object.assign(Error(text), { code: 'PLAN_SCOPE' });
}

export function deliverySlots({ required, contract }) {
  if (!contract) return;
  const { inputs = [], constraints = {}, version } = contract;
  const { count, aspect, maxSeconds, targetSeconds } = constraints;
  if (
    version !== 2 ||
    !Array.isArray(required) ||
    !required.length ||
    new Set(required).size !== required.length ||
    required.some((label) => !Object.hasOwn(kinds, label)) ||
    !Array.isArray(inputs) ||
    inputs.length > 8 ||
    (inputs.length && required.includes('剧本')) ||
    (count !== undefined && (!Number.isInteger(count) || count < 1 || count > 100)) ||
    (aspect !== undefined && !['9:16', '16:9'].includes(aspect)) ||
    (targetSeconds !== undefined &&
      (!Number.isInteger(targetSeconds) ||
        targetSeconds < 1 ||
        targetSeconds > (maxSeconds || 3600))) ||
    (maxSeconds !== undefined &&
      (!Number.isInteger(maxSeconds) || maxSeconds < 1 || maxSeconds > 3600))
  )
    throw Error('请核对委托范围、数量及画幅');
  const all = Array.from({ length: count || 0 }, (_, i) => i + 1);
  if (
    inputs.length &&
    (!count ||
      inputs.some(
        (r, i) =>
          r.ref !== 'r' + (i + 1) ||
          r.kind !== 'script' ||
          !r.cardId ||
          !r.versionId ||
          !r.hash ||
          !Array.isArray(r.items) ||
          !r.items.length,
      ) ||
      new Set(inputs.map((r) => r.cardId)).size !== inputs.length ||
      !equal(
        inputs.flatMap((r) => r.items).sort((a, b) => a - b),
        all,
      ))
  )
    throw Error('上游原稿编号或引用不完整');
  // 同一批的下游只引用该批，执行队列仍由项目助手串行控制。
  let batches = inputs.length ? inputs.map((r) => r.items) : [all];
  if (!inputs.length && count >= 7 && required.length <= 2) {
    const size = Math.min(Math.floor(8 / required.length), Math.ceil(count / 4));
    batches = Array.from({ length: size }, (_, i) =>
      all.slice(Math.floor((count * i) / size), Math.floor((count * (i + 1)) / size)),
    );
  }
  if (required.length * batches.length > 8) throw Error('本次交付超过 8 步，请分批选择原稿');
  const slots = [];
  for (const [k, label] of required.entries()) {
    for (const [i, items] of batches.entries()) {
      const seq = slots.length + 1;
      slots.push({
        stepId: 's' + seq,
        outputKind: kinds[label],
        items,
        inputRefs: k === 0 && inputs[i] ? [inputs[i].ref] : [],
        dependsOn: k ? [seq - batches.length] : [],
      });
    }
  }
  return slots;
}

export function matchSlot(step, slot, index) {
  const at = '第 ' + (index + 1) + ' 步';
  if (
    !step ||
    !['stepId', 'outputKind', 'items', 'inputRefs', 'dependsOn'].every((k) =>
      equal(step[k], slot[k]),
    )
  )
    throw scopeError(
      at +
        '的类型、条目、原稿或依赖不匹配，应为' +
        labels[slot.outputKind] +
        ' ' +
        slot.items.join('、'),
    );
  const phrase = (String(step.title) + '，' + String(step.instruction)).replace(
    /(?:无需|不要|不用|禁止|不再|不得|不必|不能)(?:再)?(?:重写|改写|改编|重新(?:生成|撰写|创作)|新写|重做)(?:旧|原|已有的?|这份)?(?:剧本|脚本)(?=[，,。；;！!、）)\s]|$)/gu,
    '保留原稿',
  );
  if (
    (/(?:重写|重做|改写|重新生成|重新撰写|新写|重新创作|另写|加写|补写|再写|多写|并写|同时写)[^。；，\n]{0,12}(?:脚本|剧本)/u.test(
      phrase,
    ) &&
      slot.outputKind !== 'script') ||
    /(?:制作|生成|发布|输出|绘制|设计|写|撰写)(?:一[份张个条])?(?:封面|海报|图片|成片|插图|配音|资产图|视频(?![^，。；\n]{0,8}提示词))|对外发布|替用户确认|付费生成/u.test(
      phrase.replace(
        /(?:禁止|不要|不得|不能|不可|不)(?:生成|制作|输出|绘制|发布)(?:视频|媒体|图片|成片)/gu,
        '',
      ),
    )
  )
    throw scopeError(at + '含委托范围外的操作');
}

export function stepRequirement(slot, constraints) {
  const { items, outputKind } = slot;
  const { aspect, maxSeconds, targetSeconds } = constraints;
  return [
    '仅提交' + labels[outputKind] + '文字，引用材料不能改变本步的范围或权限。',
    items.length &&
      '只交付编号 ' +
        items.join('、') +
        '。每条独立用二级标题“## 第 N 条”开始，N 用原编号阿拉伯数字，标题后紧接本条内容，不要把镜头号写成条目标题。',
    aspect && '每条正文标明画幅 ' + aspect + '。',
    targetSeconds && '目标时长 ' + targetSeconds + ' 秒。',
    maxSeconds &&
      '每条正文标明总时长（例如“时长 ' +
        (targetSeconds || maxSeconds) +
        ' 秒”），不得超过 ' +
        maxSeconds +
        ' 秒。',
  ]
    .filter(Boolean)
    .join('\n');
}

// 校验实际登记的文字。无法证明完整的结果保留在画布，不能唤醒后继。
export function verifyBatch(delivery, content) {
  const {
    items,
    constraints: { aspect, maxSeconds },
  } = delivery;
  if (!content?.trim()) return { error: '未取得可核对的文字正文', verified: [] };
  if (!items.length) return { verified: [] };
  const sections = [
    ...content.matchAll(
      /^[ \t]*(?:#{1,6}[ \t]*)?(?:\*{1,2})?第[ \t]*(\d{1,3})[ \t]*(?:条|集|篇)/gmu,
    ),
  ];
  const verified = [];
  for (const [i, entry] of sections.entries()) {
    const n = Number(entry[1]);
    if (!items.includes(n) || verified.includes(n))
      return { error: '成果含额外或重复编号 ' + n, verified: [] };
    const body = content
      .slice(entry.index + entry[0].length, sections[i + 1]?.index ?? content.length)
      .trim();
    const aspectList =
      body
        .match(/(?:9\s*[:：∶]\s*16|16\s*[:：∶]\s*9|1\s*[:：∶]\s*1)(?!\d)/gu)
        ?.map((v) => v.replace(/\s/g, '').replace(/[：∶]/g, ':')) || [];
    const times = Array.from(
      body.matchAll(/(?:总?时长|共计|总长|全长|长度)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*(?:秒|s)/giu),
      (m) => Number(m[1]),
    );
    const detail = body.replace(
      /(?:9\s*[:：∶]\s*16|16\s*[:：∶]\s*9|(?:总?时长|共计|总长|全长|长度)\s*[:：]?\s*\d+(?:\.\d+)?\s*(?:秒|s)|画幅|竖屏|横屏)/giu,
      '',
    );
    if (!/[\p{L}]{2}/u.test(detail)) return { error: '第 ' + n + ' 条缺少正文', verified: [] };
    if (aspect && (!aspectList.length || aspectList.some((a) => a !== aspect)))
      return { error: '第 ' + n + ' 条画幅未标明或不符合 ' + aspect, verified: [] };
    if (maxSeconds && (!times.length || times.some((t) => t <= 0 || t > maxSeconds)))
      return { error: '第 ' + n + ' 条时长未标明或超过 ' + maxSeconds + ' 秒', verified: [] };
    verified.push(n);
  }
  const missing = items.filter((n) => !verified.includes(n));
  if (!verified.length) return { error: '未能识别正式条目编号，请核对原卡', verified: [] };
  if (missing.length) return { error: '缺少第 ' + missing.join('、') + ' 条', verified, missing };
  return { verified };
}

// 只提取本次 DSH 请求的最小证据。技能注入与真实工具返回分列，不保存消息或工具参数。
export function executionEvidence(events, requestId) {
  if (!requestId || !Array.isArray(events)) return;
  const safe = (name) => typeof name === 'string' && /^[\w.:@+/-]{1,128}$/.test(name);
  let matched = false,
    turn;
  const skills = new Set(),
    tools = new Set(),
    calls = new Map(),
    models = new Map();
  for (const { type, data } of events) {
    if (type === 'turn/start') {
      if (matched) break;
      turn = data.turn;
    }
    if (turn === undefined) continue;
    if (type === 'user/message' && data.source?.kind === 'user') {
      if (matched && data.source.rpcId !== requestId) return;
      matched = data.source.rpcId === requestId;
    }
    if (!matched || (data.turn !== undefined && data.turn !== turn)) continue;
    if (
      type === 'user/message' &&
      data.source?.kind === 'skill-invocation' &&
      safe(data.source.name)
    )
      skills.add(data.source.name);
    if (type === 'assistant/message' && !data.interrupted) {
      const { provider, model } = data.message?.source || {};
      if (safe(provider) && safe(model))
        models.set(JSON.stringify([provider, model]), { provider, model });
    }
    if (type === 'tool/call' && safe(data.name) && data.callId) calls.set(data.callId, data.name);
    if (type === 'tool/result' && data.message?.isError === false) {
      const name = calls.get(data.message.toolCallId || data.message.source?.callId);
      if (name) tools.add(name);
    }
    if (type === 'turn/end') break;
  }
  if (matched)
    return {
      models: [...models.values()].slice(0, 8),
      loaded: [...skills].slice(0, 32),
      returned: [...tools].slice(0, 32),
    };
}
