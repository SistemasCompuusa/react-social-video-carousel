# react-social-video-carousel

A React carousel of vertical social videos (TikTok, Instagram, Facebook, YouTube / Shorts and direct MP4 files) shown as cover cards. The center card is highlighted, the others are smaller (and optionally grayscale). Every card has a bottom overlay slot where your app can render anything, for example a product mini-card. Clicking a card opens a modal with the official embed player of the platform.

![Coverflow moving between video cards with the arrow buttons](docs/preview.gif)

- No video is hosted or proxied by the library. It only does presentation and configuration; your backend supplies the data.
- Zero runtime dependencies. Peer dependencies: `react` and `react-dom` `>=18 <20`.
- Plain CSS with CSS variables (class names prefixed `rsvc-`). No Tailwind, no CSS-in-JS, no Swiper.
- SSR safe (Next.js App Router, Vite, any React 18/19 setup). Card sizes are responsive in the server HTML already. The build ships with a `'use client'` banner.
- TypeScript types included.

## Install

```bash
npm install react-social-video-carousel
```

## Quick start

### Next.js (App Router)

```tsx
'use client'

import { VideoCarousel } from 'react-social-video-carousel'
import 'react-social-video-carousel/styles.css'

const items = [
  { id: 1, url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { id: 2, url: 'https://www.tiktok.com/@scout2015/video/6718335390845095173' },
  { id: 3, url: 'https://www.instagram.com/reel/C0000000000/' },
]

export default function Videos() {
  return <VideoCarousel items={items} />
}
```

The library entry already starts with `'use client'`, so it can be imported from a Server Component as well. Pass only serializable data and use render props (`renderOverlay`, `renderModalFooter`) from a Client Component.

### Vite

```tsx
import { VideoCarousel } from 'react-social-video-carousel'
import 'react-social-video-carousel/styles.css'

export function App() {
  return (
    <VideoCarousel
      items={[
        { id: 'a', url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Demo' },
        { id: 'b', url: 'https://www.facebook.com/watch/?v=10153231379946729' },
      ]}
      renderOverlay={(item) => <strong>{item.title}</strong>}
    />
  )
}
```

### Overlay with a product card

```tsx
interface Product {
  name: string
  price: string
  image: string
}

<VideoCarousel<Product>
  items={items}
  renderOverlay={(item, { active }) => (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <img src={item.data?.image} alt="" width={40} height={40} />
      <div style={{ flex: 1 }}>
        <strong>{item.data?.name}</strong>
        <div>{item.data?.price}</div>
      </div>
      <button type="button" disabled={!active}>Buy</button>
    </div>
  )}
/>
```

The overlay sits on top of the card button, not inside it, so buttons and links work without opening the modal. Clicks and key presses inside the overlay do not bubble to the carousel.

## Item shape

```ts
interface VideoItem<T = unknown> {
  id: string | number
  url?: string
  platform?: 'tiktok' | 'instagram' | 'facebook' | 'youtube' | 'video'
  externalId?: string
  embedUrl?: string
  cover?: string
  title?: string
  author?: string
  data?: T
}
```

A video is resolved in this order:

1. `embedUrl` is used as is (must be `http`/`https`). The platform comes from `item.platform`, then from `url`, then from the embed URL itself, and defaults to `'video'`. A `'video'` platform whose embed URL ends in `.mp4`, `.webm`, `.ogg` or `.mov` is played with a native `<video>` element; any other URL is placed in an `<iframe>` when its host is allowed (see [Embed hosts and sandbox](#embed-hosts-and-sandbox)), otherwise the modal shows an "Open original" link.
2. `platform` + `externalId` build the official embed URL (for `'video'`, `externalId` is the file URL).
3. `url` is parsed with `parseVideoUrl`.

Cover image: `item.cover`, otherwise the thumbnail derived from the URL (YouTube only), otherwise a neutral gradient placeholder with the platform icon. TikTok, Instagram and Facebook do not expose thumbnails without a network call or API, so provide `cover` for them (your backend usually has one).

`data` is free for your own payload (product, SKU, campaign...) and is passed back to every callback and render prop.

### `parseVideoUrl(url)`

```ts
import { parseVideoUrl } from 'react-social-video-carousel'

parseVideoUrl('https://youtu.be/dQw4w9WgXcQ')
```

Pure function, no network. Returns `ParsedVideo | null`:

```ts
interface ParsedVideo {
  platform: VideoPlatform
  id?: string
  kind?: 'post' | 'reel' | 'short' | 'video'
  url: string
  embedUrl?: string
  thumbnailUrl?: string
  canEmbed: boolean
}
```

URLs without protocol get `https://`. Only `http` and `https` are accepted; anything else (for example `javascript:`) returns `null`.

## Props

All props are optional except `items`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `VideoItem<T>[]` | required | Videos to show. |
| `layout` | `'coverflow' \| 'slider' \| 'grid'` | `'coverflow'` | `coverflow`: highlighted center card with scaled / gray neighbors. `slider`: uniform cards, no scale. `grid`: CSS grid, no scrolling and no arrows. |
| `slidesPerView` | `number \| Record<number, number>` | `{ 0: 1.4, 640: 3, 1024: 5 }` | Visible cards. Object keys are min viewport widths in px (the smallest one also applies below its width); fractions show a peek. In `grid` the value is rounded down to get the column count. |
| `aspectRatio` | `string` | `'3 / 4'` | CSS aspect ratio of a card. |
| `gap` | `number` | `16` | Gap between cards in px. |
| `radius` | `number` | `16` | Card border radius in px. |
| `activeScale` | `number` | `1.12` | Scale of the centered card (coverflow). |
| `inactiveScale` | `number` | `0.92` | Scale of the other cards (coverflow). |
| `inactiveGrayscale` | `boolean` | `true` | Applies `--rsvc-inactive-filter` to the cover of non-centered cards (coverflow). |
| `initialIndex` | `number` | middle item | Card centered on mount. If `items` starts empty, it is applied when the first items arrive, without firing `onActiveChange`. |
| `autoScroll` | `number` | `0` | Interval in ms. `0` disables it. Loops back to the start. See [Auto scroll](#auto-scroll) for when it pauses. |
| `showArrows` | `boolean` | `true` | Previous / next buttons. Hidden in `grid` and on touch devices (`@media (hover: none)`). |
| `showDots` | `boolean` | `false` | Pagination dots. |
| `openIn` | `'modal' \| 'none'` | `'modal'` | With `'none'`, clicking a card only fires the callbacks. |
| `showPlatformBadge` | `boolean` | `true` | Platform icon (top-left) and centered play icon. |
| `allowedEmbedHosts` | `string[]` | none | Extra hosts that may be loaded in the modal `<iframe>`. Each entry matches that host and its subdomains. |
| `nonce` | `string` | none | CSP nonce set on the `<style>` element rendered for `slidesPerView`. |
| `renderOverlay` | `(item, { active, index }) => ReactNode` | none | Content of the bottom overlay slot of each card. |
| `renderModalFooter` | `(item) => ReactNode` | none | Content shown under the player in the modal. |
| `onItemClick` | `(item, index) => void` | none | Fired on every card click (also with `openIn="none"`). |
| `onOpen` | `(item) => void` | none | Fired when the modal opens. |
| `onClose` | `(item) => void` | none | Fired when the modal closes. |
| `onActiveChange` | `(item, index) => void` | none | Fired when the centered card changes. |
| `labels` | `Partial<{ previous; next; play; close; openOriginal; carousel }>` | English | Accessible labels, see below. |
| `className` | `string` | none | Extra class on the root element. |
| `style` | `CSSProperties` | none | Inline style on the root element (a good place for CSS variables). |
| `classNames` | `Partial<Record<Slot, string>>` | none | Extra classes per slot, see below. |
| `ref` | `Ref<HTMLDivElement>` | none | Forwarded to the root element. |

Default labels: `previous: 'Previous'`, `next: 'Next'`, `play: 'Play video'`, `close: 'Close'`, `openOriginal: 'Open original'`, `carousel: 'Video carousel'`.

`aspectRatio`, `gap`, `radius`, `activeScale` and `inactiveScale` are written as inline CSS variables only when you pass them, so the stylesheet defaults can still be overridden from CSS.

### Auto scroll

With `autoScroll` greater than `0` the carousel advances on that interval. A step is skipped while:

- the pointer is over the carousel, on devices where `(hover: hover)` matches;
- an element inside it has visible keyboard focus (`:focus-visible`), so clicking with a mouse does not keep it paused;
- a finger is touching it, or less than `autoScroll` ms have passed since the last touch ended or the last `wheel` event on it;
- the visitor has `prefers-reduced-motion: reduce` set.

It also stops while the modal is open. If the modal was opened and closed with the keyboard, focus returns to the card, so it stays paused until focus leaves the carousel. It never runs in `grid`.

## Server rendering

`slidesPerView` is applied with CSS. The root renders a small `<style>` element with one rule per breakpoint, scoped to that instance through `data-rsvc-id`, so the server HTML already has the right card width and column count. Scrolling to the initial card happens in the browser after hydration.

If your Content Security Policy restricts styles, pass `nonce`. Without it the `<style>` element is blocked and the stylesheet defaults apply (`1.4` cards, `1` column). A nonce does not cover the `style` attribute that the `aspectRatio`, `gap`, `radius`, `activeScale`, `inactiveScale` and `style` props produce in server HTML.

### Standalone components

`VideoCard` and `VideoModal` are exported for custom layouts.

```tsx
<VideoCard item={item} active index={0} showPlatformBadge renderOverlay={...} onClick={(item, index) => {}} classNames={...} labels={...} />

<VideoModal item={item} open={open} onClose={() => setOpen(false)} labels={...} footer={<Footer />} classNames={...} allowedEmbedHosts={[...]} />
```

`VideoCard` also accepts `distance` (0, 1 or 2) which is exposed as `data-distance`.

## Styling

Import the stylesheet once: `import 'react-social-video-carousel/styles.css'`.

### CSS variables

Defined on `.rsvc-root` with these defaults. Override them with `style`, `className` or `classNames.root` on the same element (a rule on a parent does not win over a variable declared on `.rsvc-root` itself). `--rsvc-slides` and `--rsvc-columns` come from the generated `slidesPerView` rule: change them with `slidesPerView`, or override them with the `style` prop.

| Variable | Default | Description |
| --- | --- | --- |
| `--rsvc-gap` | `16px` | Gap between cards. |
| `--rsvc-radius` | `16px` | Card radius. |
| `--rsvc-aspect-ratio` | `3 / 4` | Card aspect ratio. |
| `--rsvc-slides` | `1.4` | Visible cards. Set per breakpoint from `slidesPerView`. |
| `--rsvc-columns` | `1` | Columns in `grid`. Set per breakpoint from `slidesPerView`. |
| `--rsvc-active-scale` | `1.12` | Centered card scale (coverflow). |
| `--rsvc-inactive-scale` | `0.92` | Other cards scale (coverflow). |
| `--rsvc-inactive-filter` | `grayscale(1) brightness(.95)` | Filter on the cover of non-centered cards. |
| `--rsvc-card-bg` | `#111` | Card background. |
| `--rsvc-card-shadow` | `0 8px 24px rgba(0,0,0,.18)` | Card shadow. |
| `--rsvc-overlay-bg` | `rgba(255,255,255,.72)` | Overlay panel background. |
| `--rsvc-overlay-blur` | `12px` | Overlay backdrop blur. |
| `--rsvc-overlay-color` | `#111` | Overlay text color. |
| `--rsvc-overlay-padding` | `10px` | Overlay padding. |
| `--rsvc-accent` | `#e11d48` | Accent color (focus rings, hover play button, active dot). |
| `--rsvc-arrow-bg` | `rgba(255,255,255,.94)` | Arrow background. |
| `--rsvc-arrow-color` | `#111` | Arrow icon color. |
| `--rsvc-arrow-size` | `44px` | Arrow diameter. |
| `--rsvc-dot-color` | `rgba(0,0,0,.25)` | Dot color. |
| `--rsvc-dot-active-color` | `var(--rsvc-accent)` | Active dot color. |
| `--rsvc-viewport-padding-y` | `28px` | Vertical room so the scaled card and shadows are not clipped. |
| `--rsvc-modal-backdrop` | `rgba(0,0,0,.75)` | Modal backdrop. |
| `--rsvc-modal-radius` | `16px` | Modal player radius. |
| `--rsvc-z-modal` | `1000` | Modal z-index. |
| `--rsvc-transition` | `250ms ease` | Transition of scale, filter and controls. |

The modal is rendered in a portal on `document.body`, so it is not inside `.rsvc-root`. The modal variables (`--rsvc-modal-backdrop`, `--rsvc-modal-radius`, `--rsvc-z-modal`, `--rsvc-accent`) therefore read their values from where the modal lives: set them on `:root` / `body`, or on the backdrop with `classNames.modalBackdrop`.

```css
.my-dark.rsvc-root {
  --rsvc-card-bg: #1c1c24;
  --rsvc-overlay-bg: rgba(20, 20, 28, 0.7);
  --rsvc-overlay-color: #fff;
}

.my-dark-modal {
  --rsvc-modal-backdrop: rgba(5, 5, 10, 0.9);
}
```

```tsx
<VideoCarousel items={items} className="my-dark" classNames={{ modalBackdrop: 'my-dark-modal' }} />
```

### Data attributes

Each card exposes `data-platform`, `data-active="true|false"`, `data-distance="0|1|2"` and `data-index`. The root exposes `data-layout`, `data-grayscale` and `data-rsvc-id`.

### `classNames` slots

Classes are appended to the built-in ones.

| Slot | Element | Built-in class |
| --- | --- | --- |
| `root` | Root element | `rsvc-root` |
| `viewport` | Scroll container | `rsvc-viewport` |
| `track` | Row of cards | `rsvc-track` |
| `card` | Card | `rsvc-card` |
| `cardActive` | Centered card (added to `card`) | `rsvc-card-active` |
| `cover` | Cover wrapper | `rsvc-cover` |
| `badge` | Platform icon | `rsvc-badge` |
| `play` | Play icon | `rsvc-play` |
| `overlay` | Overlay slot | `rsvc-overlay` |
| `arrow` | Previous and next buttons | `rsvc-arrow` |
| `dots` | Dots container | `rsvc-dots` |
| `dot` | Each dot | `rsvc-dot` |
| `modal` | Dialog element | `rsvc-modal` |
| `modalBackdrop` | Fullscreen backdrop | `rsvc-modal-backdrop` |
| `modalContent` | Player box | `rsvc-modal-content` |
| `modalClose` | Close button | `rsvc-modal-close` |

## Platform support and limits

| Platform | Accepted URLs | Embed |
| --- | --- | --- |
| YouTube | `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `m.youtube.com` | `youtube-nocookie.com/embed/ID` with autoplay. Cover derived automatically. |
| TikTok | `tiktok.com/@user/video/ID` | `tiktok.com/embed/v2/ID`. Short links (`vm.tiktok.com`, `vt.tiktok.com`, `tiktok.com/t/...`) cannot be resolved without a network call, so the modal shows an "Open original" link. |
| Instagram | `/p/`, `/reel/`, `/reels/`, `/tv/` (with optional username prefix) | `instagram.com/{p\|reel}/CODE/embed/`. |
| Facebook | `/watch/?v=`, `/<page>/videos/ID`, `/reel/ID`, `fb.watch/CODE`, `/share/v/CODE`, `/share/r/CODE` | `facebook.com/plugins/video.php`. |
| Direct video | URL ending in `.mp4`, `.webm`, `.ogg` or `.mov` | Native `<video controls autoPlay playsInline>`. |

Limits to keep in mind:

- Embeds are the official iframes. Each platform decides whether a given post can be embedded; private posts, age-restricted videos or owners who disabled embedding will show the platform's own error inside the iframe.
- Instagram and Facebook embeds may require the viewer to be allowed to see the content and may ask for a login on their side.
- Autoplay inside iframes depends on browser policies. The modal opens after a user click, which allows autoplay in most browsers.
- No platform scripts (such as `embed.js`) are ever loaded, and `dangerouslySetInnerHTML` is never used.
- Covers for TikTok, Instagram and Facebook must be supplied by you.
- Only `http` and `https` URLs are accepted for `url` and `embedUrl`.
- Keyboard focus that enters a third-party iframe cannot be intercepted by the page, so `Escape` is not delivered while the iframe itself has focus. Use the close button or click the backdrop.

### Embed hosts and sandbox

An `<iframe>` is only created when the embed URL host is `youtube.com`, `youtube-nocookie.com`, `tiktok.com`, `instagram.com`, `facebook.com` (or a subdomain of one of them), or is listed in `allowedEmbedHosts`:

```tsx
<VideoCarousel items={items} allowedEmbedHosts={['player.vimeo.com']} />
```

Entries are host names only (no protocol, port or path). Any other embed URL shows the "Open original" link, pointing to `item.url`, or to the embed URL when there is no `item.url`. Direct video files played in `<video>` are not restricted by host.

Every iframe has `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation allow-forms"`, so the embedded page cannot navigate your page. `allow-scripts` together with `allow-same-origin` does not isolate a page served from your own origin, so do not list your own host.

## Privacy

The carousel renders cover images and no third-party iframe. Iframes (and therefore any request to YouTube, TikTok, Instagram or Facebook) are created only after the visitor clicks a card and the modal opens. Cover images load from the URLs you provide (YouTube covers derived automatically come from `i.ytimg.com`; provide your own `cover` to avoid that). Your application is responsible for obtaining any consent required in your jurisdiction before opening embeds, for example by passing `openIn="none"` and opening the modal yourself after consent.

## Accessibility

- The root is a `region` labeled with `labels.carousel`; the scroll area is focusable and `ArrowLeft` / `ArrowRight` move to the previous / next card.
- Each card holds a real `<button>` (`.rsvc-card-button`) that covers it and is named after the video, so `Enter` and `Space` open it. The overlay is a sibling above that button, so its links and buttons are not nested inside another control. The focus ring is drawn around the card with `:has()`, and inside it in browsers without `:has()`.
- Arrow buttons are disabled at the ends and have `aria-label`s from `labels`.
- Transitions are disabled and scrolling is instant with `prefers-reduced-motion: reduce`; auto scroll is paused.
- The modal has `role="dialog"` and `aria-modal="true"`, labeled with the item title. `Escape` or a backdrop click closes it, the body scroll is locked, focus moves to the close button, `Tab` is trapped inside, and focus returns to the previously focused element on close.
- Provide meaningful `title` values; they are used as the card and dialog names.

## License

MIT
