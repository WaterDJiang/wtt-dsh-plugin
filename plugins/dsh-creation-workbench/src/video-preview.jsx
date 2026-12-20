import React, { useEffect, useRef, useState } from 'react'

export function VideoPreview({ onOpenDetails, ...props }) {
  // Chromium can enter fullscreen on the second click, before dblclick is dispatched.
  const details = onOpenDetails && {
    onClickCapture(event) { if (event.detail === 2) event.preventDefault() },
    onDoubleClickCapture(event) {
      event.preventDefault()
      event.stopPropagation()
      onOpenDetails()
    },
  }
  return <PlayableMedia {...props} {...details} kind="video" />
}

export function PlayableMedia({ kind, src, deferDesktopSeek = false, ...props }) {
  const Player = kind === 'audio' ? 'audio' : 'video'
  if (src?.startsWith('dsh-app://') && new URL(src).searchParams.get('preview') === '1') {
    return <DesktopMedia key={src} kind={Player} src={src} deferSeek={deferDesktopSeek} {...props} />
  }
  return <Player src={src} controls preload="metadata" playsInline {...props} />
}

function DesktopMedia({ kind: Player, src, deferSeek, onPointerDown, onFocus, onPlay, onLoadedMetadata, ...props }) {
  const player = useRef(null)
  const preparation = useRef(null)
  const [objectUrl, setObjectUrl] = useState('')
  const [preparing, setPreparing] = useState(false)

  function prepare() {
    if (preparation.current) return
    const operation = { controller: new AbortController() }
    preparation.current = operation
    const { signal } = operation.controller
    setPreparing(true)

    // The desktop bridge drops Content-Length, which Chromium needs for media seeking.
    fetch(src, { credentials: 'same-origin', signal }).then(response => {
      if (!response.ok || !response.headers.get('Content-Type')?.startsWith(Player + '/')) throw new Error('媒体预览读取失败')
      return response.blob()
    }).then(blob => {
      if (signal.aborted || !player.current || !blob.size) return
      operation.url = URL.createObjectURL(blob)
      const { currentTime, paused, playbackRate } = player.current
      operation.restore = { currentTime, paused, playbackRate }
      setObjectUrl(operation.url)
    }).catch(() => {}).finally(() => {
      if (signal.aborted) return
      if (!operation.url) preparation.current = null
      setPreparing(false)
    })
  }

  useEffect(() => {
    if (!deferSeek) prepare()
    return () => {
      const operation = preparation.current
      preparation.current = null
      operation?.controller.abort()
      if (operation?.url) URL.revokeObjectURL(operation.url)
    }
  }, [])

  function restorePlayback(event) {
    const video = event.currentTarget
    const operation = preparation.current
    if (operation?.restore && operation.url === video.currentSrc) {
      const { currentTime, paused, playbackRate } = operation.restore
      operation.restore = null
      if (currentTime > 0) video.currentTime = Math.min(currentTime, video.duration)
      video.playbackRate = playbackRate
      if (!paused) void video.play().catch(() => {})
    }
    onLoadedMetadata?.(event)
  }

  return <Player ref={player} src={objectUrl || src} controls preload="metadata" playsInline {...props}
    aria-busy={preparing || undefined} onLoadedMetadata={restorePlayback}
    onPointerDown={event => { prepare(); onPointerDown?.(event) }}
    onFocus={event => { prepare(); onFocus?.(event) }}
    onPlay={event => { prepare(); onPlay?.(event) }} />
}
