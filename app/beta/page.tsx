import type { Metadata } from 'next';
import { Answer } from './answer';

export const metadata: Metadata = {
  title: '그래서 뭐 사면 돼? · 피카바이',
  description: '피카바이가 토너 하나를 골라 드려요.',
};

export default function Beta() {
  return <Answer kind="토너" />;
}
