import { accessSync, constants, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { spawn } from './local-process.mjs';
import { fileURLToPath } from 'node:url';

const renderer = fileURLToPath(new URL('./bot-deck.py', import.meta.url));
export const templates = ['lecture-blue@1', 'workshop-jade@1'];

export function deckProcess(service, mode, input, signal) {
  signal?.throwIfAborted();
  if (!['check', 'render', 'inspect'].includes(mode)) throw Error('课件操作无效');
  if (input.length > 20 * 1024 * 1024) throw Error('课件超过 20 MiB');
  return new Promise((resolve, reject) => {
    const abort = AbortSignal.timeout(45000);
    const child = spawn(service.python, ['-I', renderer, mode], {
      signal: signal ? AbortSignal.any([signal, abort]) : abort,
    });
    const output = [];
    let size = 0,
      error = '';
    child.on('error', reject);
    child.stderr.on('data', (part) => {
      if (error.length < 1800) error += part.toString();
    });
    child.stdout.on('data', (part) => {
      size += part.length;
      if (size > 16 * 1024 * 1024) {
        child.kill();
        reject(Error('课件内容过大，请分章制作'));
        return;
      }
      output.push(part);
    });
    child.on('close', (code) => {
      if (code !== 0)
        return reject(Error('课件处理失败，' + (error.trim() || '请核对 Python 与 python-pptx 依赖')));
      resolve(Buffer.concat(output));
    });
    child.stdin.on('error', (e) => {
      if (e.code !== 'EPIPE') reject(e);
    });
    child.stdin.end(input);
  });
}

// Cache successful runtime preflights only. Rendering and document validation always inspect real bytes.
const environments = new WeakMap();
function pythonPath(command) {
  if (path.isAbsolute(command)) return command;
  if (process.platform === 'win32' || command.includes('/') || !process.env.PATH) return null;
  for (const folder of process.env.PATH.split(path.delimiter)) {
    const file = path.resolve(folder, command);
    try {
      accessSync(file, constants.X_OK);
      if (statSync(file).isFile()) return file;
    } catch {}
  }
  return null;
}
function unchanged(entry, python) {
  if (!entry || entry.path !== python || performance.now() >= entry.expires) return false;
  try {
    for (const [file, previous] of entry.stamps) {
      const current = statSync(file);
      if (
        current.dev !== previous.dev ||
        current.ino !== previous.ino ||
        current.size !== previous.size ||
        current.mtimeMs !== previous.mtimeMs ||
        current.ctimeMs !== previous.ctimeMs
      )
        return false;
    }
    return true;
  } catch {
    return false;
  }
}
function remember(service, python, output) {
  if (!python) return;
  try {
    const info = JSON.parse(output);
    if (!info.files?.length || info.files.length > 256 || realpathSync(python) !== realpathSync(info.python))
      return;
    const names = new Set([
      python,
      renderer,
      info.asset,
      ...info.files,
      ...info.files.map((file) => path.dirname(file)),
    ]);
    const stamps = Array.from(names, (file) => [file, statSync(file)]);
    environments.set(service, { path: python, stamps, expires: performance.now() + 60000 });
  } catch {
    // A wrapper or opaque package may have no usable metadata. Its next check runs in full.
  }
}
export async function checkTemplate(service, template, signal) {
  if (!templates.includes(template)) throw Error('工作台缺少指定模板版本');
  signal?.throwIfAborted();
  const python = pythonPath(service.python);
  if (!unchanged(environments.get(service), python)) {
    environments.delete(service);
    const output = await deckProcess(service, 'check', Buffer.alloc(0), signal);
    signal?.throwIfAborted();
    remember(service, python, output);
  }
  return { template, editable: true };
}
