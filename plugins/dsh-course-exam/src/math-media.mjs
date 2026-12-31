import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';

export function decodeImage(url) {
  const m =
    typeof url === 'string' &&
    url.length < 8500000 &&
    url.match(/^data:image\/(png|jpeg);base64,([a-zA-Z0-9+/]+=*)$/);
  if (m) {
    const data = Buffer.from(m[2], 'base64');
    if (
      m[1] === 'png'
        ? data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        : data.subarray(0, 3).toString('hex') === 'ffd8ff'
    )
      return data;
  }
  throw Error('配图需为有效 PNG 或 JPEG，最多 6 MB');
}
export function imageUrl(bytes) {
  return (
    'data:image/' + (bytes[0] === 137 ? 'png' : 'jpeg') + ';base64,' + Buffer.from(bytes).toString('base64')
  );
}
export async function pdfPage(bytes, page, signal) {
  if (!Number.isInteger(page) || page < 1 || Buffer.from(bytes.subarray(0, 5)).toString() !== '%PDF-')
    throw Error('请选择有效 PDF 和页码');
  function poppler(name, args) {
    return new Promise((resolve, reject) => {
      const command =
        ['/opt/homebrew/bin/', '/usr/local/bin/', '/usr/bin/']
          .map((prefix) => prefix + name)
          .find(existsSync) || name;
      const proc = execFile(
        command,
        [...args, '-'],
        {
          env: { ...process.env, LC_ALL: 'C' },
          timeout: 25000,
          maxBuffer: 6300000,
          encoding: 'buffer',
          signal,
        },
        (e, b) => {
          if (e)
            reject(
              Error(
                e.code === 'ENOENT'
                  ? '本机缺少 Poppler，可改用逐页截图'
                  : '无法读取 PDF，请检查文件和加密状态，或使用截图',
              ),
            );
          else resolve(b);
        },
      );
      proc.stdin.on('error', () => {});
      proc.stdin.end(bytes);
    });
  }
  const pages = Number((await poppler('pdfinfo', [])).toString().match(/^Pages:\s+(\d+)/m)?.[1]);
  if (!pages || page > pages) throw Error('PDF 页码超出范围');
  const data = await poppler('pdftoppm', [
    '-f',
    String(page),
    '-l',
    String(page),
    '-scale-to',
    '1900',
    '-singlefile',
    '-jpeg',
  ]);
  return { pages, page, image: imageUrl(data) };
}
