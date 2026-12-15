import Image from 'next/image';
import coupangLogo from '../../mobile/assets/market-coupang.jpg';
import naverLogo from '../../mobile/assets/market-naverplus.jpg';
import gmarketLogo from '../../mobile/assets/market-gmarket.png';

const logos = new Map([
  ['쿠팡', coupangLogo],
  ['네이버 스토어', naverLogo],
  ['G마켓', gmarketLogo],
]);

export function StoreLabel({ store }: { store: string }) {
  const logo = logos.get(store);
  return <span className="store-label">
    {logo && <span className="store-logo">
      <Image src={logo} alt="" width={32} height={32} className={store === '쿠팡' ? 'coupang-logo' : undefined} />
    </span>}
    <span>{store}</span>
  </span>;
}
