import { useState } from 'react'
import { VideoCarousel } from '../src'
import type { VideoItem } from '../src'

interface Product {
  name: string
  price: string
  image: string
}

function svgCover(label: string, from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="300" cy="330" r="150" fill="rgba(255,255,255,0.14)"/><text x="300" y="360" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="#fff" text-anchor="middle">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function svgProduct(color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="12" fill="${color}"/><rect x="24" y="30" width="48" height="36" rx="5" fill="rgba(255,255,255,0.85)"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const products: Product[] = [
  { name: 'Wireless Mouse', price: '$24.90', image: svgProduct('#6366f1') },
  { name: 'Mechanical Keyboard', price: '$89.00', image: svgProduct('#0ea5e9') },
  { name: 'USB-C Hub 7-in-1', price: '$39.50', image: svgProduct('#10b981') },
  { name: '27 inch Monitor', price: '$219.00', image: svgProduct('#f59e0b') },
  { name: 'Webcam 1080p', price: '$44.90', image: svgProduct('#ef4444') },
  { name: 'Studio Headset', price: '$64.00', image: svgProduct('#8b5cf6') },
  { name: 'Laptop Stand', price: '$19.90', image: svgProduct('#14b8a6') },
]

const items: VideoItem<Product>[] = [
  {
    id: 1,
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'YouTube video',
    author: '@youtube',
    data: products[0],
  },
  {
    id: 2,
    url: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
    cover: svgCover('TikTok', '#111827', '#ec4899'),
    title: 'TikTok video',
    author: '@scout2015',
    data: products[1],
  },
  {
    id: 3,
    url: 'https://www.instagram.com/reel/C0000000000/',
    cover: svgCover('Instagram', '#7c3aed', '#f97316'),
    title: 'Instagram reel',
    author: '@instagram',
    data: products[2],
  },
  {
    id: 4,
    url: 'https://www.facebook.com/watch/?v=10153231379946729',
    cover: svgCover('Facebook', '#1d4ed8', '#38bdf8'),
    title: 'Facebook video',
    author: 'Facebook',
    data: products[3],
  },
  {
    id: 5,
    url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    cover: svgCover('Shorts', '#b91c1c', '#fb923c'),
    title: 'YouTube Short',
    author: '@youtube',
    data: products[4],
  },
  {
    id: 6,
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    cover: svgCover('MP4', '#065f46', '#34d399'),
    title: 'Direct MP4 file',
    author: 'MDN',
    data: products[5],
  },
  {
    id: 7,
    url: 'https://vm.tiktok.com/ZMexample/',
    cover: svgCover('Short link', '#334155', '#94a3b8'),
    title: 'TikTok short link (opens original)',
    author: '@scout2015',
    data: products[6],
  },
]

function ProductMiniCard({ product, onAdd }: { product: Product; onAdd: () => void }) {
  return (
    <div className="demo-product">
      <img src={product.image} alt="" width={44} height={44} />
      <div className="demo-product-info">
        <strong>{product.name}</strong>
        <span>{product.price}</span>
      </div>
      <button type="button" className="demo-product-button" onClick={onAdd}>
        Add
      </button>
    </div>
  )
}

export function App() {
  const [cart, setCart] = useState(0)
  const [lastEvent, setLastEvent] = useState('none')

  return (
    <main className="demo-page">
      <header className="demo-header">
        <h1>react-social-video-carousel</h1>
        <p>
          Cart items: <strong>{cart}</strong> · Last event: <code>{lastEvent}</code>
        </p>
      </header>

      <section className="demo-section">
        <h2>Coverflow with overlay product card</h2>
        <VideoCarousel<Product>
          items={items}
          autoScroll={0}
          showDots
          renderOverlay={(item) =>
            item.data ? <ProductMiniCard product={item.data} onAdd={() => setCart((value) => value + 1)} /> : null
          }
          renderModalFooter={(item) =>
            item.data ? (
              <div className="demo-modal-footer">
                <strong>{item.data.name}</strong>
                <span>{item.data.price}</span>
              </div>
            ) : null
          }
          onOpen={(item) => setLastEvent(`open ${item.id}`)}
          onClose={(item) => setLastEvent(`close ${item.id}`)}
          onActiveChange={(item, index) => setLastEvent(`active ${item.id} (#${index})`)}
        />
      </section>

      <section className="demo-section">
        <h2>Slider layout</h2>
        <VideoCarousel
          items={items}
          layout="slider"
          slidesPerView={{ 0: 1.2, 640: 2.5, 1024: 4 }}
          aspectRatio="9 / 16"
          gap={12}
          radius={12}
          showDots
        />
      </section>

      <section className="demo-section">
        <h2>Grid layout</h2>
        <VideoCarousel
          items={items.slice(0, 4)}
          layout="grid"
          slidesPerView={{ 0: 2, 1024: 4 }}
          showPlatformBadge
        />
      </section>

      <section className="demo-section demo-section-dark">
        <h2>Dark theme through CSS variables</h2>
        <VideoCarousel<Product>
          items={items}
          className="demo-dark"
          classNames={{ modalBackdrop: 'demo-dark-modal' }}
          inactiveGrayscale={false}
          activeScale={1.08}
          inactiveScale={0.88}
          renderOverlay={(item) =>
            item.data ? <ProductMiniCard product={item.data} onAdd={() => setCart((value) => value + 1)} /> : null
          }
        />
      </section>
    </main>
  )
}
