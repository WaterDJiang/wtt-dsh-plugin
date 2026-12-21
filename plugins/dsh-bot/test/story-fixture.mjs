// 合成历史库，三张旧卡覆盖十条剧本，其他成果只用于排除误选。
export function draftSet(
  id = 'set1',
  sessionId = 'group',
  target = { projectId: 'P', canvasId: 'C' },
) {
  const batches = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9, 10],
  ]
  const rows = ['选题', '角色设定', '剧本一', '剧本二', '剧本三', '剧本评审', '剧本汇总'].map(
    (title, i) => {
      const items = batches[i - 2]
      const ref = {
        ...target,
        nodeId: id + 'n' + i,
        cardId: id + 'c' + i,
        versionId: id + 'v' + i,
        number: i + 1,
      }
      const text =
        items
          ?.map(
            (item) =>
              '## 第 ' +
              item +
              ' 条 · 讲师和橘猫\n竖屏 9:16，12 秒。第 ' +
              item +
              ' 次训练，橘猫不说话。',
          )
          .join('\n') || '只做设计辅助，不是正稿。'
      return { title, items, ref, text }
    },
  )
  const job = {
    id,
    sessionId,
    workspace: 'space',
    phase: 'completed',
    goal: '做 10 条 9:16 的剧本，目标 12 秒，最长 15 秒。',
    target,
    updated: 1,
    project: {
      state: 'done',
      steps: rows.map((r) => ({ state: 'done', title: r.title, outputs: [r.ref] })),
    },
  }
  return { job, rows, batches }
}
