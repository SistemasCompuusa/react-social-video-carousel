import type { ParsedVideo } from './types'

const VIDEO_FILE = /\.(mp4|webm|ogg|mov)$/i

export function toHttpUrl(input: string): URL | null {
  const trimmed = typeof input === 'string' ? input.trim() : ''
  if (!trimmed) return null

  let candidate: string
  if (trimmed.startsWith('//')) {
    candidate = `https:${trimmed}`
  } else if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed
  } else if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed) || trimmed.startsWith('/')) {
    return null
  } else {
    candidate = `https://${trimmed}`
  }

  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

export function isVideoFileUrl(value: string): boolean {
  const url = toHttpUrl(value)
  return url ? VIDEO_FILE.test(url.pathname) : false
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1`
}

export function youtubeThumbnailUrl(id: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`
}

export function tiktokEmbedUrl(id: string): string {
  return `https://www.tiktok.com/embed/v2/${encodeURIComponent(id)}`
}

export function instagramEmbedUrl(type: 'p' | 'reel', code: string): string {
  return `https://www.instagram.com/${type}/${encodeURIComponent(code)}/embed/`
}

export function facebookEmbedUrl(href: string): string {
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&show_text=false&autoplay=true`
}

export function matchesHost(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

function segmentsOf(url: URL): string[] {
  return url.pathname.split('/').filter(Boolean)
}

function parseYouTube(url: URL): ParsedVideo | null {
  const host = url.hostname
  const segments = segmentsOf(url)
  let id: string | null | undefined = null
  let kind: 'short' | 'video' = 'video'

  if (host === 'youtu.be') {
    id = segments[0]
  } else if (matchesHost(host, 'youtube.com') || matchesHost(host, 'youtube-nocookie.com')) {
    const [first, second] = segments
    if (first === 'watch') {
      id = url.searchParams.get('v')
    } else if (first === 'shorts') {
      id = second
      kind = 'short'
    } else if (first === 'embed' || first === 'v' || first === 'live') {
      id = second
    }
  }

  if (!id || !/^[\w-]{11}$/.test(id)) return null

  return {
    platform: 'youtube',
    id,
    kind,
    url: url.href,
    embedUrl: youtubeEmbedUrl(id),
    thumbnailUrl: youtubeThumbnailUrl(id),
    canEmbed: true,
  }
}

function parseTikTok(url: URL): ParsedVideo | null {
  const host = url.hostname
  if (!matchesHost(host, 'tiktok.com')) return null

  const segments = segmentsOf(url)
  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com' || segments[0] === 't') {
    return { platform: 'tiktok', url: url.href, canEmbed: false }
  }

  const match = url.pathname.match(/\/(?:video|v)\/(\d+)/) ?? url.pathname.match(/\/embed\/v2\/(\d+)/)
  if (!match) return null

  return {
    platform: 'tiktok',
    id: match[1],
    kind: 'video',
    url: url.href,
    embedUrl: tiktokEmbedUrl(match[1]),
    canEmbed: true,
  }
}

function parseInstagram(url: URL): ParsedVideo | null {
  if (!matchesHost(url.hostname, 'instagram.com')) return null

  const match = url.pathname.match(/^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/)
  if (!match) return null

  const type = match[1] === 'p' ? 'p' : 'reel'
  return {
    platform: 'instagram',
    id: match[2],
    kind: type === 'p' ? 'post' : 'reel',
    url: url.href,
    embedUrl: instagramEmbedUrl(type, match[2]),
    canEmbed: true,
  }
}

function parseFacebook(url: URL): ParsedVideo | null {
  const host = url.hostname
  const isShortHost = host === 'fb.watch'
  if (!isShortHost && !matchesHost(host, 'facebook.com')) return null

  const [first, second, third] = segmentsOf(url)
  let id: string | null | undefined = null
  let kind: 'reel' | 'video' = 'video'

  if (isShortHost) {
    id = first
  } else if (first === 'watch') {
    id = url.searchParams.get('v')
  } else if (first === 'reel') {
    id = second
    kind = 'reel'
  } else if (first === 'share' && (second === 'v' || second === 'r')) {
    id = third
    kind = second === 'r' ? 'reel' : 'video'
  } else {
    const match = url.pathname.match(/\/videos\/(?:[^/]+\/)?(\d+)/)
    id = match ? match[1] : null
  }

  if (!id) return null

  return {
    platform: 'facebook',
    id,
    kind,
    url: url.href,
    embedUrl: facebookEmbedUrl(url.href),
    canEmbed: true,
  }
}

function parseDirectVideo(url: URL): ParsedVideo | null {
  if (!VIDEO_FILE.test(url.pathname)) return null
  return {
    platform: 'video',
    kind: 'video',
    url: url.href,
    embedUrl: url.href,
    canEmbed: true,
  }
}

export function parseVideoUrl(url: string): ParsedVideo | null {
  const parsed = toHttpUrl(url)
  if (!parsed) return null
  return (
    parseYouTube(parsed) ??
    parseTikTok(parsed) ??
    parseInstagram(parsed) ??
    parseFacebook(parsed) ??
    parseDirectVideo(parsed)
  )
}
