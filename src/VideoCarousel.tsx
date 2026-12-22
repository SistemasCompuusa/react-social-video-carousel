import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import type { CSSProperties, ForwardedRef, KeyboardEvent, ReactElement, Ref, RefObject } from 'react'
import { ChevronIcon } from './icons'
import { VideoCard } from './VideoCard'
import { VideoModal } from './VideoModal'
import type { VideoCarouselProps, VideoItem } from './types'
import {
  DEFAULT_SLIDES_PER_VIEW,
  clamp,
  cx,
  matchesMedia,
  mergeLabels,
  normalizeSlides,
  prefersReducedMotion,
} from './utils'

function slidesCss(id: string, config: VideoCarouselProps['slidesPerView']): string {
  return normalizeSlides(config ?? DEFAULT_SLIDES_PER_VIEW)
    .map(([min, slides], index) => {
      const columns = Math.max(1, Math.floor(slides))
      const rule = `.rsvc-root[data-rsvc-id=${id}]{--rsvc-slides:${slides};--rsvc-columns:${columns}}`
      return index > 0 && min > 0 ? `@media (min-width: ${min}px){${rule}}` : rule
    })
    .join('')
}

function useTouchAndWheel(rootRef: RefObject<HTMLDivElement | null>) {
  const touchesRef = useRef(new Set<number>())
  const releasedAtRef = useRef(Number.NEGATIVE_INFINITY)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const touches = touchesRef.current

    const markReleased = () => {
      releasedAtRef.current = performance.now()
    }
    const handleTouchEnd = (event: Event) => {
      for (const touch of Array.from((event as TouchEvent).changedTouches)) touches.delete(touch.identifier)
      markReleased()
    }
    const handleTouchStart = (event: TouchEvent) => {
      for (const touch of Array.from(event.changedTouches)) touches.add(touch.identifier)
      event.target?.addEventListener('touchend', handleTouchEnd)
      event.target?.addEventListener('touchcancel', handleTouchEnd)
    }

    root.addEventListener('touchstart', handleTouchStart, { passive: true })
    root.addEventListener('wheel', markReleased, { passive: true })
    return () => {
      root.removeEventListener('touchstart', handleTouchStart)
      root.removeEventListener('wheel', markReleased)
      touches.clear()
    }
  }, [])

  return { touchesRef, releasedAtRef }
}

function isHovered(root: HTMLElement): boolean {
  return matchesMedia('(hover: hover)') && root.matches(':hover')
}

function hasVisibleFocus(root: HTMLElement): boolean {
  const focused = document.activeElement
  return focused !== null && root.contains(focused) && focused.matches(':focus-visible')
}

function VideoCarouselInner<T = unknown>(props: VideoCarouselProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const {
    items,
    layout = 'coverflow',
    slidesPerView,
    aspectRatio,
    gap,
    radius,
    activeScale,
    inactiveScale,
    inactiveGrayscale = true,
    initialIndex,
    autoScroll = 0,
    showArrows = true,
    showDots = false,
    openIn = 'modal',
    showPlatformBadge = true,
    allowedEmbedHosts,
    nonce,
    renderOverlay,
    renderModalFooter,
    onItemClick,
    onOpen,
    onClose,
    onActiveChange,
    labels,
    className,
    style,
    classNames,
  } = props

  const text = mergeLabels(labels)
  const count = items.length
  const isGrid = layout === 'grid'
  const styleId = `rsvc-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const rootRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const targetRef = useRef<number | null>(null)
  const initializedRef = useRef(count > 0)
  const { touchesRef, releasedAtRef } = useTouchAndWheel(rootRef)

  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, [])

  const [activeIndex, setActiveIndex] = useState(() =>
    clamp(initialIndex ?? Math.floor((count - 1) / 2), 0, Math.max(count - 1, 0)),
  )
  const activeRef = useRef(activeIndex)
  const reportedRef = useRef(activeIndex)
  const [openItem, setOpenItem] = useState<VideoItem<T> | null>(null)
  const modalOpen = openItem !== null

  const commitActive = (index: number) => {
    activeRef.current = index
    setActiveIndex(index)
  }

  const centerOn = (index: number, behavior: ScrollBehavior) => {
    const viewport = viewportRef.current
    const card = trackRef.current?.children[index] as HTMLElement | undefined
    if (!viewport || !card) return
    const left = card.offsetLeft + card.offsetWidth / 2 - viewport.clientWidth / 2
    viewport.scrollTo({ left, behavior })
  }

  const measureActive = () => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track || track.children.length === 0) return
    const center = viewport.scrollLeft + viewport.clientWidth / 2
    let best = 0
    let bestDistance = Number.POSITIVE_INFINITY
    for (let index = 0; index < track.children.length; index += 1) {
      const card = track.children[index] as HTMLElement
      const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center)
      if (distance < bestDistance) {
        best = index
        bestDistance = distance
      }
    }
    if (best !== activeRef.current) commitActive(best)
    if (targetRef.current === best) targetRef.current = null
  }

  const handleScroll = () => {
    if (frameRef.current) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0
      measureActive()
    })
  }

  const go = (delta: number) => {
    if (count === 0) return
    const base = targetRef.current ?? activeRef.current
    const next = clamp(base + delta, 0, count - 1)
    if (next === base) return
    targetRef.current = next
    centerOn(next, prefersReducedMotion() ? 'auto' : 'smooth')
  }

  const goTo = (index: number) => {
    targetRef.current = index
    centerOn(index, prefersReducedMotion() ? 'auto' : 'smooth')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(1)
    }
  }

  const releaseTarget = () => {
    targetRef.current = null
  }

  useEffect(() => {
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
    }
  }, [])

  useEffect(() => {
    if (initializedRef.current || count === 0) return
    initializedRef.current = true
    const index = clamp(initialIndex ?? Math.floor((count - 1) / 2), 0, count - 1)
    reportedRef.current = index
    commitActive(index)
  }, [count])

  useEffect(() => {
    if (isGrid) return
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    let viewportWidth = viewport.clientWidth
    let trackWidth = track.offsetWidth
    centerOn(activeRef.current, 'auto')

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (viewport.clientWidth === viewportWidth && track.offsetWidth === trackWidth) return
      viewportWidth = viewport.clientWidth
      trackWidth = track.offsetWidth
      centerOn(activeRef.current, 'auto')
    })
    observer.observe(viewport)
    observer.observe(track)
    return () => observer.disconnect()
  }, [isGrid, count])

  useEffect(() => {
    if (count > 0 && activeRef.current > count - 1) commitActive(count - 1)
  }, [count])

  useEffect(() => {
    if (reportedRef.current === activeIndex) return
    reportedRef.current = activeIndex
    const item = items[activeIndex]
    if (item && onActiveChange) onActiveChange(item, activeIndex)
  }, [activeIndex])

  useEffect(() => {
    if (isGrid || autoScroll <= 0 || count < 2 || modalOpen) return
    const timer = window.setInterval(() => {
      const root = rootRef.current
      if (!root || prefersReducedMotion() || isHovered(root) || hasVisibleFocus(root)) return
      if (touchesRef.current.size > 0 || performance.now() - releasedAtRef.current < autoScroll) return
      const base = targetRef.current ?? activeRef.current
      const next = base + 1 >= count ? 0 : base + 1
      targetRef.current = next
      centerOn(next, 'smooth')
    }, autoScroll)
    return () => window.clearInterval(timer)
  }, [autoScroll, isGrid, count, modalOpen])

  const handleCardClick = (item: VideoItem<T>, index: number) => {
    onItemClick?.(item, index)
    if (openIn === 'modal') {
      setOpenItem(item)
      onOpen?.(item)
    }
  }

  const handleModalClose = () => {
    const closing = openItem
    setOpenItem(null)
    if (closing) onClose?.(closing)
  }

  const variables: Record<string, string | number> = {}
  if (aspectRatio !== undefined) variables['--rsvc-aspect-ratio'] = aspectRatio
  if (gap !== undefined) variables['--rsvc-gap'] = `${gap}px`
  if (radius !== undefined) variables['--rsvc-radius'] = `${radius}px`
  if (activeScale !== undefined) variables['--rsvc-active-scale'] = activeScale
  if (inactiveScale !== undefined) variables['--rsvc-inactive-scale'] = inactiveScale
  const rootStyle = { ...variables, ...style } as CSSProperties

  const scrollable = !isGrid
  const lastIndex = count - 1

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={text.carousel}
      className={cx('rsvc-root', className, classNames?.root)}
      style={rootStyle}
      data-layout={layout}
      data-grayscale={inactiveGrayscale ? 'true' : 'false'}
      data-rsvc-id={styleId}
    >
      <style nonce={nonce}>{slidesCss(styleId, slidesPerView)}</style>
      <div className="rsvc-stage">
        <div
          ref={viewportRef}
          role="group"
          tabIndex={scrollable ? 0 : undefined}
          className={cx('rsvc-viewport', classNames?.viewport)}
          onScroll={scrollable ? handleScroll : undefined}
          onKeyDown={scrollable ? handleKeyDown : undefined}
          onPointerDown={scrollable ? releaseTarget : undefined}
          onWheel={scrollable ? releaseTarget : undefined}
        >
          <div ref={trackRef} className={cx('rsvc-track', classNames?.track)}>
            {items.map((item, index) => (
              <VideoCard<T>
                key={item.id}
                item={item}
                index={index}
                active={scrollable && index === activeIndex}
                distance={Math.min(2, Math.abs(index - activeIndex))}
                showPlatformBadge={showPlatformBadge}
                renderOverlay={renderOverlay}
                onClick={handleCardClick}
                classNames={classNames}
                labels={labels}
              />
            ))}
          </div>
        </div>
        {showArrows && scrollable && count > 1 && (
          <>
            <button
              type="button"
              className={cx('rsvc-arrow', 'rsvc-arrow-prev', classNames?.arrow)}
              aria-label={text.previous}
              disabled={activeIndex <= 0}
              onClick={() => go(-1)}
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              className={cx('rsvc-arrow', 'rsvc-arrow-next', classNames?.arrow)}
              aria-label={text.next}
              disabled={activeIndex >= lastIndex}
              onClick={() => go(1)}
            >
              <ChevronIcon direction="right" />
            </button>
          </>
        )}
      </div>
      {showDots && scrollable && count > 1 && (
        <div className={cx('rsvc-dots', classNames?.dots)}>
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={cx('rsvc-dot', classNames?.dot)}
              data-active={index === activeIndex ? 'true' : 'false'}
              aria-label={item.title ?? String(index + 1)}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      )}
      {openIn === 'modal' && (
        <VideoModal<T>
          item={openItem}
          open={modalOpen}
          onClose={handleModalClose}
          labels={labels}
          classNames={classNames}
          allowedEmbedHosts={allowedEmbedHosts}
          footer={openItem && renderModalFooter ? renderModalFooter(openItem) : null}
        />
      )}
    </div>
  )
}

export const VideoCarousel = forwardRef(VideoCarouselInner) as <T = unknown>(
  props: VideoCarouselProps<T> & { ref?: Ref<HTMLDivElement> },
) => ReactElement | null
