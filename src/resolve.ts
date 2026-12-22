import {
  facebookEmbedUrl,
  instagramEmbedUrl,
  parseVideoUrl,
  tiktokEmbedUrl,
  toHttpUrl,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
} from './parse'
import type { ParsedVideo, VideoItem, VideoPlatform } from './types'

function fromExternalId(
  platform: VideoPlatform,
  externalId: string,
  fromUrl: ParsedVideo | null,
): ParsedVideo | null {
  const id = externalId.trim()
  if (!id) return null
  const sameKind = fromUrl && fromUrl.platform === platform ? fromUrl.kind : undefined

  if (platform === 'youtube') {
    return {
      platform,
      id,
      kind: sameKind ?? 'video',
      url: fromUrl?.url ?? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      embedUrl: youtubeEmbedUrl(id),
      thumbnailUrl: youtubeThumbnailUrl(id),
      canEmbed: true,
    }
  }

  if (platform === 'tiktok') {
    const embedUrl = tiktokEmbedUrl(id)
    return {
      platform,
      id,
      kind: 'video',
      url: fromUrl?.url ?? embedUrl,
      embedUrl,
      canEmbed: true,
    }
  }

  if (platform === 'instagram') {
    const kind = sameKind === 'post' ? 'post' : 'reel'
    return {
      platform,
      id,
      kind,
      url: fromUrl?.url ?? `https://www.instagram.com/${kind === 'post' ? 'p' : 'reel'}/${encodeURIComponent(id)}/`,
      embedUrl: instagramEmbedUrl(kind === 'post' ? 'p' : 'reel', id),
      canEmbed: true,
    }
  }

  if (platform === 'facebook') {
    const href =
      fromUrl && fromUrl.platform === 'facebook'
        ? fromUrl.url
        : `https://www.facebook.com/watch/?v=${encodeURIComponent(id)}`
    return {
      platform,
      id,
      kind: sameKind ?? 'video',
      url: href,
      embedUrl: facebookEmbedUrl(href),
      canEmbed: true,
    }
  }

  const file = toHttpUrl(id)
  if (!file) return null
  return { platform: 'video', kind: 'video', url: file.href, embedUrl: file.href, canEmbed: true }
}

export function resolveVideo<T>(item: VideoItem<T>): ParsedVideo | null {
  const fromUrl = item.url ? parseVideoUrl(item.url) : null

  if (item.embedUrl) {
    const embed = toHttpUrl(item.embedUrl)
    if (embed) {
      const raw = item.embedUrl.trim()
      const embedUrl = /^https?:\/\//i.test(raw) ? raw : embed.href
      const platform = item.platform ?? fromUrl?.platform ?? parseVideoUrl(embedUrl)?.platform ?? 'video'
      return {
        platform,
        id: item.externalId ?? fromUrl?.id,
        kind: fromUrl?.kind,
        url: fromUrl?.url ?? embedUrl,
        embedUrl,
        thumbnailUrl: fromUrl?.thumbnailUrl,
        canEmbed: true,
      }
    }
  }

  if (item.platform && item.externalId) {
    const built = fromExternalId(item.platform, String(item.externalId), fromUrl)
    if (built) return built
  }

  return fromUrl
}
