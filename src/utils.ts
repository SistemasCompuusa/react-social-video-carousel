import type { SlidesPerView, VideoLabels } from './types'

export const DEFAULT_LABELS: VideoLabels = {
  previous: 'Previous',
  next: 'Next',
  play: 'Play video',
  close: 'Close',
  openOriginal: 'Open original',
  carousel: 'Video carousel',
}

export const DEFAULT_SLIDES_PER_VIEW: SlidesPerView = { 0: 1.4, 640: 3, 1024: 5 }

export function mergeLabels(labels?: Partial<VideoLabels>): VideoLabels {
  const merged: VideoLabels = { ...DEFAULT_LABELS }
  if (!labels) return merged
  for (const key of Object.keys(labels) as Array<keyof VideoLabels>) {
    const value = labels[key]
    if (typeof value === 'string') merged[key] = value
  }
  return merged
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function matchesMedia(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

export function prefersReducedMotion(): boolean {
  return matchesMedia('(prefers-reduced-motion: reduce)')
}

export function normalizeSlides(value: SlidesPerView): Array<[number, number]> {
  const points: Array<[number, number]> =
    typeof value === 'number'
      ? [[0, value]]
      : Object.entries(value).map(([min, slides]) => [Number(min), Number(slides)])

  const valid = points
    .filter(([min, slides]) => Number.isFinite(min) && Number.isFinite(slides) && slides > 0)
    .sort((a, b) => a[0] - b[0])

  return valid.length > 0 ? valid : normalizeSlides(DEFAULT_SLIDES_PER_VIEW)
}
