import React from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'

function download(file) {
  const data = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0))
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }
}
export function DeliveryFiles({ files }) {
  if (!files?.length) return null
  const bundle = files.at(-1)
  return (
    <div className="wt-files">
      <Button size="sm" variant="primary" onClick={() => download(bundle)}>
        下载{bundle.name}
      </Button>
      <details>
        <summary>单独下载 · {files.length - 1} 个文件</summary>
        <div>
          {files.slice(0, -1).map((f) => (
            <button key={f.name} type="button" onClick={() => download(f)}>
              {f.name.endsWith('.svg') && (
                <img alt="" src={'data:image/svg+xml;base64,' + f.data} />
              )}
              {f.name}
            </button>
          ))}
        </div>
      </details>
    </div>
  )
}
