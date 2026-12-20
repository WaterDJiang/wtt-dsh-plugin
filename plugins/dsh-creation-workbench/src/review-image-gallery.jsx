import React, { createContext, useContext, useMemo, useEffect, useId, useRef, useState } from 'react'
import { PanelHeader, UiButton } from './ui/controls.jsx'
import { PlayableMedia } from './video-preview.jsx'
import { OutputPreview } from './output-preview.jsx'
import { reviewMediaFromQuestion } from './conversation-file.mjs'
import './review-image-gallery.css'

export const ConversationMediaContext = createContext(null)
export const MediaTaskContext = createContext(null)

export const AssistantMedia = React.memo(function AssistantMedia({ blocks }) {
  const media = useContext(ConversationMediaContext), taskId = useContext(MediaTaskContext)
  const items = useMemo(() => {
    const text = blocks?.filter(block => block.kind === 'text').map(block => block.text).join('\n')
    return reviewMediaFromQuestion(media?.root, text, true)
  }, [media?.root, blocks])
  if (!items.length) return null
  return <ReviewMediaGallery items={items} getHref={(item, preview) => media.getHref(item, preview, taskId)} />
})

function pauseOtherPreviews(event) {
  const playing = event.currentTarget
  const scope = playing.closest('.wcc-skill-confirmation,.wcc-card-composer') || playing.closest('.wtt-embedded-chat-view')
  for (const other of scope?.querySelectorAll('.wcc-review-images audio,.wcc-review-images video') || []) {
    if (other !== playing && !other.paused) other.pause()
  }
}

function InlineFile({ item, number, href, onOpen }) {
  const ref = useRef(null)
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false)
  const [allowed, setAllowed] = useState(!item.external)
  const image = item.kind === 'image', video = item.kind === 'video'
  const label = image ? '图片' : video ? '视频' : '音频'
  useEffect(() => {
    if (image) return
    const element = ref.current
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setReady(true)
      else if (!element.getClientRects().length) element.querySelector('audio,video')?.pause()
    }, { rootMargin: '120px' })
    observer.observe(element)
    return () => {
      observer.disconnect()
      element.querySelector('audio,video')?.pause()
    }
  }, [image])
  const source = (image || ready) && allowed ? href : undefined
  const props = { src: source, onError: () => setFailed(true) }
  return <figure ref={ref} className={allowed ? `is-${item.kind}` : 'is-wide'}>
    {!allowed ? <UiButton variant="quiet" className="wcc-media-external" onClick={() => setAllowed(true)}>
      <span>加载{label}</span><small>{new URL(href).host}</small>
    </UiButton> : failed ? <div className="wcc-review-image-error">
      <span role="status">{label}无法预览，{item.external ? '链接可能已过期或不支持直接播放。' : item.hash ? '请核对文件和版本。' : '请核对文件位置或格式。'}</span>
      <UiButton size="compact" onClick={() => setFailed(false)}>重新加载</UiButton>
    </div> : image ? <UiButton variant="custom" className="wcc-review-image-thumb"
      aria-label={`放大${item.hash ? '候选' : ''}图片 ${number}：${item.name}`} onClick={onOpen}>
      <img {...props} referrerPolicy="no-referrer" loading="lazy" alt={item.name} decoding="async" />
    </UiButton> : <PlayableMedia {...props} kind={item.kind} onPlay={pauseOtherPreviews} deferDesktopSeek aria-label={`${label} ${number}：${item.name}`} />}
    <figcaption><span title={item.name}>{item.name}</span>
      {video && allowed && !failed && <UiButton variant="ghost" size="compact" aria-label={`放大${item.hash ? '候选' : ''}视频 ${number}：${item.name}`}
        onClick={() => { ref.current?.querySelector('video')?.pause(); onOpen() }}>放大</UiButton>}
    </figcaption>
  </figure>
}

function CandidateDialog({ image, number, getHref, onClose }) {
  const dialog = useRef(null), titleId = useId(), [failed, setFailed] = useState(false)
  const prefix = image.hash ? '候选' : '预览'
  const video = image.kind === 'video'
  useEffect(() => {
    const trigger = document.activeElement, element = dialog.current
    element.showModal()
    return () => { element.close(); if (trigger?.isConnected) trigger.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={dialog} className="wcc-review-image-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }} onKeyDown={event => event.stopPropagation()}>
    <PanelHeader title={`${prefix} ${number} · ${image.name}`} titleId={titleId} downloadHref={image.external ? undefined : getHref(image, false)}
      onClose={onClose} closeLabel={!image.hash ? '关闭预览' : video ? '关闭候选视频' : '关闭候选图片'} />
    <div className="wcc-review-image-full">{video
      ? image.external ? <video controls playsInline src={image.path}/> : <OutputPreview type="video" title={image.name} src={getHref(image, true)} deferDesktopSeek />
      : failed ? <p role="alert">图片暂时无法预览，请关闭后重新核对文件与校验值。</p>
      : <img referrerPolicy="no-referrer" src={image.external ? image.path : getHref(image, true)} alt={`${prefix}图片 ${number}：${image.name}`} onError={() => setFailed(true)} />}</div>
  </dialog>
}

export function ReviewMediaGallery({ items, getHref, onOpen }) {
  const [opened, setOpened] = useState(null)
  const counts = ['image','video','audio'].map((kind, i) => {
    const count = items.filter(item => item.kind === kind).length
    return count ? count + [' 张图片',' 段视频',' 段音频'][i] : ''
  }).filter(Boolean)
  const index = opened ? items.findIndex(item => item.path === opened.path && item.hash === opened.hash) : -1
  return <section className="wcc-review-images nowheel nodrag" aria-label={`媒体预览，共 ${items.length} 项`}>
    {items.length > 1 && <div className="wcc-media-counts">{counts.join(' · ')}</div>}
    <div className="wcc-review-image-grid" tabIndex={items.length > 1 ? 0 : undefined}>{items.map((item, i) => {
      const href = item.external ? item.path : getHref(item, true)
      return <InlineFile key={href} item={item} number={i + 1} href={href}
        onOpen={() => { if (!onOpen || onOpen(item)) setOpened(item) }}/>
    })}</div>
    {index >= 0 && <CandidateDialog image={items[index]} number={index + 1} getHref={getHref} onClose={() => setOpened(null)} />}
  </section>
}
