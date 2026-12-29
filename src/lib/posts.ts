import { getCollection } from 'astro:content';
import { showExamples } from './examples';
import { getNotes, isEmpty, type Note } from './notes';

export interface Post {
  id: string;
  title: string;
  description: string;
  date: Date;
  lang: string;
  example: boolean;
  body: string;
  /** 이 글이 엮은 노트 */
  notes: Note[];
}

export const postUrl = (id: string) => `/posts/${id}/`;

async function load(): Promise<Post[]> {
  const notes = new Map((await getNotes()).map((n) => [n.id, n]));
  const failed: string[] = [];
  const posts = (await getCollection('posts')).flatMap((entry) => {
    const data = entry.data as Record<string, any>;
    const example = data.example === true;
    if (example && !showExamples) return [];
    const body = entry.body ?? '';
    const errors: string[] = [];
    const missing = ['title', 'description', 'date', 'lang', 'notes'].filter((key) => isEmpty(data[key]));
    if (missing.length) errors.push(`메타데이터가 빠졌습니다: ${missing.join(', ')}`);
    if (!isEmpty(data.date) && !(data.date instanceof Date && !isNaN(+data.date))) errors.push('date는 2026-12-29 형식이어야 합니다.');
    if (!/^[a-z0-9-]+$/.test(entry.id)) errors.push('파일 이름은 영문 소문자, 숫자, -만 쓸 수 있습니다.');
    if (!body.trim()) errors.push('본문이 비어 있습니다.');
    if (!isEmpty(data.notes) && !Array.isArray(data.notes)) errors.push('notes는 노트 주소의 목록이어야 합니다.');
    const ids: string[] = Array.isArray(data.notes) ? data.notes.map(String) : [];
    const linked = [...body.matchAll(/\]\(\/notes\/([^/)]+\/[^/)#]+)\/?(?:#[^)]*)?\)/g)].map((m) => m[1]);
    for (const id of new Set([...ids, ...linked])) if (!notes.has(id)) errors.push(`연결한 노트가 없습니다: ${id}`);
    if (errors.length) failed.push(`\n  src/content/posts/${entry.id}.md\n` + errors.map((e) => `    - ${e}`).join('\n'));
    else if (ids.length < 3 || ids.length > 5) console.warn(`[글 경고] ${entry.id}: 노트 ${ids.length}개를 엮었습니다. 3~5개를 권합니다.`);
    return [{ ...data, id: entry.id, example, body, notes: ids.map((id) => notes.get(id)!) } as Post];
  });
  if (failed.length) throw new Error('글 형식 오류\n' + failed.join('\n') + '\n');
  return posts.sort((a, b) => +b.date - +a.date || a.id.localeCompare(b.id));
}

let cache: Promise<Post[]> | undefined;
export const getPosts = (): Promise<Post[]> => (import.meta.env.DEV ? load() : (cache ??= load()));
