import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon, ExternalIcon } from './icons'
import { isVideoFileUrl, matchesHost, toHttpUrl } from './parse'
import { resolveVideo } from './resolve'
import type { ParsedVideo, VideoModalProps } from './types'
import { cx, mergeLabels } from './utils'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),iframe,video[controls],[tabindex]:not([tabindex="-1"])'

const IFRAME_ALLOW = 'autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write'

const IFRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms'

const EMBED_HOSTS = ['youtube.com', 'youtube-nocookie.com', 'tiktok.com', 'instagram.com', 'facebook.com']

function isAllowedEmbed(value: string, extraHosts: string[] = []): boolean {
  const url = toHttpUrl(value)
  if (!url) return false
  return [...EMBED_HOSTS, ...extraHosts].some((host) => matchesHost(url.hostname, host.trim().toLowerCase()))
}

function isPortrait(video: ParsedVideo): boolean {
  if (video.platform === 'tiktok' || video.platform === 'instagram') return true
  if (video.platform === 'facebook') return video.kind === 'reel'
  if (video.platform === 'youtube') return video.kind === 'short'
  return false
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => !element.hasAttribute('hidden'),
  )
}

export function VideoModal<T = unknown>({
  item,
  open,
  onClose,
  labels,
  footer,
  classNames,
  allowedEmbedHosts,
}: VideoModalProps<T>) {
  const [mounted, setMounted] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const pressedOnBackdrop = useRef(false)
  const text = mergeLabels(labels)
  const parsed = useMemo(() => (item ? resolveVideo(item) : null), [item])
  const visible = mounted && open && item !== null

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!visible) return

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const body = document.body
    const previousOverflow = body.style.overflow
    const previousPaddingRight = body.style.paddingRight
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    if (scrollbar > 0) {
      const current = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0
      body.style.paddingRight = `${current + scrollbar}px`
    }
    body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return
      const focusable = focusableIn(dialog)
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const current = document.activeElement
      const inside = current instanceof Node && dialog.contains(current)

      if (event.shiftKey && (!inside || current === first || current === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!inside || current === last)) {
        event.preventDefault()
        first.focus()
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      const dialog = dialogRef.current
      if (dialog && event.target instanceof Node && !dialog.contains(event.target)) {
        closeRef.current?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      body.style.overflow = previousOverflow
      body.style.paddingRight = previousPaddingRight
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }, [visible])

  if (!visible || !item) return null

  const embedUrl = parsed && parsed.canEmbed ? parsed.embedUrl : undefined
  const originalUrl = (item.url ? toHttpUrl(item.url) : null) ?? (embedUrl ? toHttpUrl(embedUrl) : null)
  const isFile = parsed?.platform === 'video' && embedUrl !== undefined && isVideoFileUrl(embedUrl)
  const playable = embedUrl !== undefined && (isFile || isAllowedEmbed(embedUrl, allowedEmbedHosts))
  const title = item.title ?? item.author ?? text.play

  const handleBackdropPointerDown = (event: MouseEvent<HTMLDivElement>) => {
    pressedOnBackdrop.current = event.target === event.currentTarget
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && pressedOnBackdrop.current) onClose()
    pressedOnBackdrop.current = false
  }

  let player
  if (parsed && embedUrl && playable) {
    const portrait = isPortrait(parsed)
    player = (
      <div
        className={cx('rsvc-modal-content', classNames?.modalContent)}
        data-orientation={portrait ? 'portrait' : 'landscape'}
        data-platform={parsed.platform}
      >
        {isFile ? (
          <video
            key={embedUrl}
            className="rsvc-modal-media"
            src={embedUrl}
            controls
            autoPlay
            playsInline
            aria-label={title}
          />
        ) : (
          <iframe
            key={embedUrl}
            className="rsvc-modal-media"
            src={embedUrl}
            title={title}
            sandbox={IFRAME_SANDBOX}
            allow={IFRAME_ALLOW}
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
    )
  } else if (originalUrl) {
    player = (
      <div
        className={cx('rsvc-modal-content', classNames?.modalContent)}
        data-orientation="fallback"
        data-platform={parsed?.platform}
      >
        <a className="rsvc-modal-link" href={originalUrl.href} target="_blank" rel="noopener noreferrer">
          <ExternalIcon />
          <span>{text.openOriginal}</span>
        </a>
      </div>
    )
  } else {
    player = (
      <div
        className={cx('rsvc-modal-content', classNames?.modalContent)}
        data-orientation="fallback"
      />
    )
  }

  return createPortal(
    <div
      className={cx('rsvc-modal-backdrop', classNames?.modalBackdrop)}
      onMouseDown={handleBackdropPointerDown}
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx('rsvc-modal', classNames?.modal)}
      >
        <button
          ref={closeRef}
          type="button"
          className={cx('rsvc-modal-close', classNames?.modalClose)}
          aria-label={text.close}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
        {player}
        {footer ? <div className="rsvc-modal-footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
