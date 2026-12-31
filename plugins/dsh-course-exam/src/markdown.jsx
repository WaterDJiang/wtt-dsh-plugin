import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { mathHtml } from './formula.mjs';
import { mediaPattern } from './math.mjs';
import { MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';

const labels = {
  code: {
    copyLabel: '复制代码',
    copiedLabel: '已复制',
    toolbarLabels: { codeLabel: '代码', wrapLabel: '自动换行', unwrapLabel: '取消换行' },
  },
  footnotes: '脚注',
};

export const MediaContext = createContext(null);
export function MathText({ children }) {
  return <span className="ex-formula" dangerouslySetInnerHTML={{ __html: mathHtml(children ?? '') }} />;
}
export function Figure({ id, image, alt = '题图' }) {
  const act = useContext(MediaContext);
  const [src, setSrc] = useState('');
  const dialog = useRef(null);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    let alive = true;
    setSrc('');
    if (id)
      act.call('figure', { id }).then(
        (r) => {
          if (alive) setSrc(r.image);
        },
        () => {
          if (alive) setSrc('missing');
        },
      );
    return () => {
      alive = false;
    };
  }, [id, act?.course]);
  if (!id && !image) return null;
  const url = image || src;
  if (!url || url === 'missing') return <small>{url ? '配图缺失，请检查原件' : '正在读取配图…'}</small>;
  return (
    <div className="ex-figure">
      <button
        type="button"
        aria-label={'放大' + alt}
        onClick={() => {
          setZoom(false);
          dialog.current.showModal();
        }}
      >
        <img src={url} alt={alt} />
        <span>放大</span>
      </button>
      <dialog ref={dialog} aria-label={alt} onKeyDown={(e) => e.stopPropagation()}>
        <div className="ex-row">
          <b>{alt}</b>
          <button type="button" onClick={() => dialog.current.close()}>
            关闭
          </button>
        </div>
        <div className="ex-zoom">
          <img src={url} alt={alt} data-zoom={zoom} onClick={() => setZoom(!zoom)} />
        </div>
      </dialog>
    </div>
  );
}

function RichBlock({ text }) {
  if (!text.trim()) return null;
  if (!/\$[^$]+\$|\\[([]/.test(text) || text.trimStart().startsWith('~~~'))
    return <MarkdownText text={text} labels={labels} />;
  const heading = text.match(/^#{1,6}\s+(.+)$/);
  if (heading)
    return (
      <h4>
        <MathText>{heading[1]}</MathText>
      </h4>
    );
  if (text.includes('\n') && !text.includes('$$') && !text.includes('\\[')) {
    const lines = text.split('\n');
    if (lines[0].includes('|') && /^[\s|:-]+$/.test(lines[1]) && lines[1].includes('-')) {
      return (
        <table>
          <tbody>
            {lines.map((line, i) =>
              i === 1 ? null : (
                <tr key={i}>
                  {line
                    .trim()
                    .replace(/^\||\|$/g, '')
                    .split('|')
                    .map((v, j) => (
                      <td key={j}>
                        <MathText>{v}</MathText>
                      </td>
                    ))}
                </tr>
              ),
            )}
          </tbody>
        </table>
      );
    }
    return lines.map((line, i) => <RichBlock key={i} text={line} />);
  }
  return (
    <p>
      {text.split(/(\*\*.+?\*\*)/g).map((v, i) =>
        i % 2 ? (
          <strong key={i}>
            <MathText>{v.slice(2, -2)}</MathText>
          </strong>
        ) : (
          <MathText key={i}>{v}</MathText>
        ),
      )}
    </p>
  );
}
export function CourseMarkdown({ text = '' }) {
  const parts = [];
  let offset = 0;
  function append(chunk) {
    const blocks = /\$[^$]+\$|\\[([]/.test(chunk) ? chunk.split(/\n\s*\n/) : [chunk];
    for (const block of blocks) parts.push(<RichBlock key={parts.length} text={block} />);
  }
  for (const m of text.matchAll(mediaPattern)) {
    append(text.slice(offset, m.index));
    parts.push(<Figure key={parts.length} id={m[2]} alt={m[1] || '配图'} />);
    offset = m.index + m[0].length;
  }
  append(text.slice(offset));
  return <div className="ex-markdown">{parts}</div>;
}
