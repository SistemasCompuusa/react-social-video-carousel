import type { CSSProperties, ReactNode } from 'react'

export type VideoPlatform = 'tiktok' | 'instagram' | 'facebook' | 'youtube' | 'video'

export interface VideoItem<T = unknown> {
  id: string | number
  url?: string
  platform?: VideoPlatform
  externalId?: string
  embedUrl?: string
  cover?: string
  title?: string
  author?: string
  data?: T
}

export interface ParsedVideo {
  platform: VideoPlatform
  id?: string
  kind?: 'post' | 'reel' | 'short' | 'video'
  url: string
  embedUrl?: string
  thumbnailUrl?: string
  canEmbed: boolean
}

export type VideoLayout = 'coverflow' | 'slider' | 'grid'

export type SlidesPerView = number | Record<number, number>

export interface VideoLabels {
  previous: string
  next: string
  play: string
  close: string
  openOriginal: string
  carousel: string
}

export type VideoClassNameSlot =
  | 'root'
  | 'viewport'
  | 'track'
  | 'card'
  | 'cardActive'
  | 'cover'
  | 'badge'
  | 'play'
  | 'overlay'
  | 'arrow'
  | 'dots'
  | 'dot'
  | 'modal'
  | 'modalBackdrop'
  | 'modalContent'
  | 'modalClose'

export type VideoClassNames = Partial<Record<VideoClassNameSlot, string>>

export interface OverlayState {
  active: boolean
  index: number
}

export interface VideoCarouselProps<T = unknown> {
  items: VideoItem<T>[]
  layout?: VideoLayout
  slidesPerView?: SlidesPerView
  aspectRatio?: string
  gap?: number
  radius?: number
  activeScale?: number
  inactiveScale?: number
  inactiveGrayscale?: boolean
  initialIndex?: number
  autoScroll?: number
  showArrows?: boolean
  showDots?: boolean
  openIn?: 'modal' | 'none'
  allowedEmbedHosts?: string[]
  nonce?: string
  showPlatformBadge?: boolean
  renderOverlay?: (item: VideoItem<T>, state: OverlayState) => ReactNode
  renderModalFooter?: (item: VideoItem<T>) => ReactNode
  onItemClick?: (item: VideoItem<T>, index: number) => void
  onOpen?: (item: VideoItem<T>) => void
  onClose?: (item: VideoItem<T>) => void
  onActiveChange?: (item: VideoItem<T>, index: number) => void
  labels?: Partial<VideoLabels>
  className?: string
  style?: CSSProperties
  classNames?: VideoClassNames
}

export interface VideoCardProps<T = unknown> {
  item: VideoItem<T>
  active?: boolean
  index?: number
  distance?: number
  showPlatformBadge?: boolean
  renderOverlay?: (item: VideoItem<T>, state: OverlayState) => ReactNode
  onClick?: (item: VideoItem<T>, index: number) => void
  classNames?: VideoClassNames
  labels?: Partial<VideoLabels>
}

export interface VideoModalProps<T = unknown> {
  item: VideoItem<T> | null
  open: boolean
  onClose: () => void
  labels?: Partial<VideoLabels>
  footer?: ReactNode
  classNames?: VideoClassNames
  allowedEmbedHosts?: string[]
}
