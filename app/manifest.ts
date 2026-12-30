import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'peekabuy! 피카바이',
    short_name: '피카바이',
    description: '살 물건을 입력하면 쿠팡과 네이버 쇼핑의 인기 제품을 알려줘요.',
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    // Lists 피카바이 in Android's share menu once installed. iPhones don't support this.
    share_target: { action: '/admin/add', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
    background_color: '#FB5561',
    theme_color: '#FFFFFF',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
