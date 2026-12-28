'use client';

import { useEffect, useRef, useState } from 'react';

export function AccountPreview({ mode, onClose }: { mode: 'login' | 'save'; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [provider, setProvider] = useState<'카카오' | 'Apple' | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  return <dialog
    className="account-preview" ref={dialog} aria-labelledby="account-preview-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
  >
    <div className="account-handle" aria-hidden="true" />
    <h2 id="account-preview-title">{mode === 'save' ? <>나중에도 볼 수 있게<br />저장해 둘까요?</> : '피카바이에 로그인'}</h2>
    <p className="fine">{mode === 'save' ? '지금 찜한 상품은 이 브라우저 탭에 임시로 담겼어요.' : '소셜 로그인 미리보기예요.'}</p>
    <button type="button" className="button account-kakao" onClick={() => setProvider('카카오')}>카카오로 시작하기</button>
    <button type="button" className="button secondary" onClick={() => setProvider('Apple')}>Apple로 시작하기</button>
    {provider && <p className="account-status" role="status">{provider} 로그인은 아직 연결 전이에요.</p>}
    <button type="button" className="button quiet" onClick={onClose}>나중에 할게요</button>
  </dialog>;
}
