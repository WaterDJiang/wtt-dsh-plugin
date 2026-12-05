import { MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';

const labels = {
  code: {
    copyLabel: '复制代码',
    copiedLabel: '已复制',
    toolbarLabels: { codeLabel: '代码', wrapLabel: '自动换行', unwrapLabel: '取消换行' },
  },
  footnotes: '脚注',
};

export function CourseMarkdown({ text }) {
  return <div className="ex-markdown"><MarkdownText text={text} labels={labels} /></div>;
}
