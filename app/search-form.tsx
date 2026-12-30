import Form from 'next/form';
import { SubmitButton } from './submit-button';

/** Searches within the open tab. */
export function SearchForm({ query, naver }: { query: string; naver: boolean }) {
  return (
    <Form action="/" className="ask">
      <label className="field">
        <span className="sr-only">살 물건</span>
        <input key={query} name="q" defaultValue={query} placeholder="사고 싶은 물건을 검색해 보세요" maxLength={50} required />
      </label>
      {naver && <input type="hidden" name="channel" value="naver" />}
      <SubmitButton />
    </Form>
  );
}
