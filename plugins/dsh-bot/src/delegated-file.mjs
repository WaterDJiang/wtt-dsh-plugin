import { randomUUID } from 'node:crypto'
import { isAbsolute, normalize, sep } from 'node:path'

const sensitive =
  /(?:^|[\/\\._ -])(?:credentials?|passwords?|passwd|secrets?|tokens?|api[_ -]?keys?|private[_ -]?keys?|id_rsa|id_ed25519|keychains?|cookies?|auth|oauth|\.env)(?=$|[\/\\._ -])|密码|口令|密钥|私钥|令牌|凭据|验证码|授权码/iu

function validPath(path) {
  if (
    typeof path !== 'string' ||
    path.length > 4096 ||
    !isAbsolute(path) ||
    normalize(path) !== path ||
    !/\.(?:md|txt)$/iu.test(path) ||
    /[\p{Cc}\p{Cf}"<>|?*]/u.test(path) ||
    /^(?:\/etc|\/private\/etc|\/proc|\/dev|\/sys|[a-z]:\\Windows)(?:[\/\\]|$)/iu.test(path) ||
    sensitive.test(path)
  )
    return false
  if (sep === '/' ? /[\\:]/.test(path) : !/^[a-z]:\\[^:]+$/i.test(path)) return false
  return path
    .split(sep)
    .slice(1)
    .every((part) => part && part.trim() === part && !part.startsWith('.') && !part.endsWith('.'))
}

export async function readDelegatedFile(agent, path, signal) {
  if (!validPath(path))
    throw Error('请只引用一份普通 Markdown 或 TXT 文件，不能使用隐藏、敏感或非标准路径。')
  let result
  try {
    signal.throwIfAborted()
    const tools = agent.ctx.get('tools')
    if (!tools.getAll(agent).some((tool) => tool.name === 'read')) throw Error()
    const call = { id: randomUUID(), name: 'read', arguments: JSON.stringify({ file_path: path }) }
    const response = await tools.execute({ agent, signal, calls: [call] })
    signal.throwIfAborted()
    const [entry] = response.results
    if (
      response.results.length !== 1 ||
      entry.callId !== call.id ||
      entry.result?.isError ||
      entry.result?.error ||
      (entry.call && (entry.call.name !== 'read' || entry.call.id !== call.id))
    )
      throw Error()
    result = entry.result?.meta
  } catch {
    if (signal?.aborted) throw new DOMException('已取消读取。', 'AbortError')
    throw Error('DSH 未完成文件读取。请核对当前对话的读取权限和审批结果。')
  }
  const incomplete = () => Error('资料为空、超过 16000 字或未完整读取。请缩短资料后重新引用。')
  if (
    !result ||
    result.path !== path ||
    result.offset !== 1 ||
    !Array.isArray(result.lines) ||
    !result.totalLines ||
    result.totalLines !== result.lines.length ||
    result.totalLines > 16000 ||
    result.truncated ||
    result.truncatedByBytes
  )
    throw incomplete()
  const lines = []
  let length = result.totalLines - 1
  for (const line of result.lines) {
    if (
      line?.number !== lines.length + 1 ||
      typeof line.text !== 'string' ||
      (length += line.text.length) > 16000 ||
      /[\r\n\0\uFFFD]|\.\.\. \(line truncated to \d+ chars\)$/u.test(line.text)
    )
      throw incomplete()
    lines.push(line.text)
  }
  const text = lines.join('\n')
  if (!text.trim()) throw incomplete()
  return text
}
