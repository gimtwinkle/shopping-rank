import Image from 'next/image';
import naverLogo from '../../mobile/assets/market-naverplus.jpg';
import gmarketLogo from '../../mobile/assets/market-gmarket.png';

const logos = new Map([
  ['네이버 스토어', naverLogo],
  ['G마켓', gmarketLogo],
]);

export function StoreLabel({ store }: { store: string }) {
  const logo = logos.get(store);
  return <span className="store-label">
    {logo && <span className="store-logo">
      <Image src={logo} alt="" width={32} height={32} />
    </span>}
    <span>{store}</span>
  </span>;
}
