import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { PlatformIcon, PlayIcon } from './icons'
import { resolveVideo } from './resolve'
import type { VideoCardProps } from './types'
import { cx, mergeLabels } from './utils'

function stopPropagation(event: MouseEvent | KeyboardEvent) {
  event.stopPropagation()
}

export function VideoCard<T = unknown>({
  item,
  active = false,
  index = 0,
  distance,
  showPlatformBadge = true,
  renderOverlay,
  onClick,
  classNames,
  labels,
}: VideoCardProps<T>) {
  const parsed = useMemo(() => resolveVideo(item), [item])
  const text = mergeLabels(labels)
  const platform = parsed?.platform ?? item.platform
  const cover = item.cover ?? parsed?.thumbnailUrl
  const [coverFailed, setCoverFailed] = useState(false)

  useEffect(() => {
    setCoverFailed(false)
  }, [cover])

  return (
    <div
      className={cx('rsvc-card', active && 'rsvc-card-active', classNames?.card, active && classNames?.cardActive)}
      data-platform={platform}
      data-active={active ? 'true' : 'false'}
      data-distance={distance ?? (active ? 0 : 1)}
      data-index={index}
    >
      <button
        type="button"
        className="rsvc-card-button"
        aria-label={item.title ? `${text.play}: ${item.title}` : text.play}
        onClick={() => onClick?.(item, index)}
      >
        <span className={cx('rsvc-cover', classNames?.cover)}>
          {cover && !coverFailed ? (
            <img
              src={cover}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              onError={() => setCoverFailed(true)}
            />
          ) : (
            <span className="rsvc-cover-placeholder">
              <PlatformIcon platform={platform} />
            </span>
          )}
        </span>
        {showPlatformBadge && (
          <>
            <span className={cx('rsvc-badge', classNames?.badge)}>
              <PlatformIcon platform={platform} />
            </span>
            <span className={cx('rsvc-play', classNames?.play)}>
              <PlayIcon />
            </span>
          </>
        )}
      </button>
      {renderOverlay && (
        <div
          className={cx('rsvc-overlay', classNames?.overlay)}
          onClick={stopPropagation}
          onKeyDown={stopPropagation}
        >
          {renderOverlay(item, { active, index })}
        </div>
      )}
    </div>
  )
}
