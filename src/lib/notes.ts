import { showExamples } from './examples';
import { getCollection } from 'astro:content';
import { parseBody, type Body } from './parse';

export interface Note extends Body {
  /** kafka/linger-ms-default 형태. 그대로 주소가 된다. */
  id: string;
  title: string;
  question: string;
  project: string;
  version: string;
  date: Date;
  tags: string[];
  lang: string;
  example: boolean;
  /** "아직 모르는 것" 항목 번호(1부터)와 후속 노트 id */
  next: Map<number, string>;
}

const REQUIRED = ['title', 'question', 'project', 'version', 'date', 'tags', 'lang'];

export const isEmpty = (v: unknown) => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
export const noteUrl = (id: string) => `/notes/${id}/`;

function checkMeta(id: string, data: Record<string, any>, errors: string[]) {
  const missing = REQUIRED.filter((key) => isEmpty(data[key]));
  if (missing.length) errors.push(`메타데이터가 빠졌습니다: ${missing.join(', ')}`);
  for (const key of ['title', 'question', 'project', 'version', 'lang']) {
    if (!isEmpty(data[key]) && typeof data[key] !== 'string') errors.push(`${key}는 따옴표로 감싼 글자여야 합니다. (예: "4.0")`);
  }
  if (!isEmpty(data.date) && !(data.date instanceof Date && !isNaN(+data.date))) errors.push('date는 2026-12-29 형식이어야 합니다.');
  if (!isEmpty(data.tags) && !Array.isArray(data.tags)) errors.push('tags는 [태그, 태그] 형식의 목록이어야 합니다.');
  const folder = id.split('/')[0];
  if (typeof data.project === 'string' && data.project.trim().toLowerCase().replace(/\s+/g, '-') !== folder) {
    errors.push(`project "${data.project}"와 폴더 "${folder}"가 다릅니다.`);
  }
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)) errors.push('폴더와 파일 이름은 영문 소문자, 숫자, -만 쓸 수 있습니다.');
}

function parseNext(value: unknown, errors: string[]) {
  const next = new Map<number, string>();
  if (value == null) return next;
  if (typeof value !== 'object' || Array.isArray(value)) {
    errors.push('next는 "항목 번호: 노트 주소" 형식이어야 합니다. (예: 1: kafka/linger-ms-default)');
    return next;
  }
  for (const [key, id] of Object.entries(value)) next.set(Number(key), String(id));
  return next;
}

function warn(note: Note) {
  const say = (text: string) => console.warn(`[노트 경고] ${note.id}: ${text}`);
  const answer = plain(note.answer);
  const sentences = answer.match(/[.?!](?=\s|$)/g)?.length ?? 0;
  if (note.question.length > 60) say(`질문이 ${note.question.length}자입니다. 60자 이내를 권합니다.`);
  if (answer.length > 200) say(`답이 ${answer.length}자입니다. 200자 이내를 권합니다.`);
  if (sentences > 3) say(`답이 ${sentences}문장으로 보입니다. 세 문장 이내를 권합니다.`);
}

/** 마크다운 표시를 걷어낸 글자. 검색 결과 설명에 쓴다. */
export const plain = (md: string) =>
  md.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();

async function load(): Promise<Note[]> {
  const problems = new Map<string, string[]>();
  const all = (await getCollection('notes')).map((entry) => {
    const errors: string[] = [];
    const data = entry.data as Record<string, any>;
    checkMeta(entry.id, data, errors);
    const next = parseNext(data.next, errors);
    const body = parseBody(entry.body ?? '', errors);
    problems.set(entry.id, errors);
    return { ...data, ...body, id: entry.id, next, example: data.example === true } as Note;
  });

  const byId = new Map(all.map((n) => [n.id, n]));
  for (const note of all) {
    const errors = problems.get(note.id)!;
    for (const [item, id] of note.next) {
      const target = byId.get(id);
      if (!(item >= 1 && item <= note.unknowns.length)) errors.push(`next ${item}번에 해당하는 "아직 모르는 것" 항목이 없습니다. (항목 ${note.unknowns.length}개)`);
      if (!target) errors.push(`next가 가리키는 노트가 없습니다: ${id}`);
      else if (id === note.id) errors.push('next가 자기 자신을 가리킵니다.');
      else if (target.example && !note.example) errors.push(`next가 배포에서 빠지는 예시 노트를 가리킵니다: ${id}`);
    }
  }

  const failed = [...problems].filter(([, errors]) => errors.length);
  if (failed.length) {
    throw new Error('노트 형식 오류\n' + failed.map(([id, errors]) => `\n  src/content/notes/${id}.md\n` + errors.map((e) => `    - ${e}`).join('\n')).join('\n') + '\n');
  }
  const visible = all.filter((n) => showExamples || !n.example);
  visible.forEach(warn);
  return visible.sort((a, b) => +b.date - +a.date || a.id.localeCompare(b.id));
}

let cache: Promise<Note[]> | undefined;
/** 모든 노트를 검사해서 돌려준다. 하나라도 형식이 틀리면 빌드가 실패한다. */
export const getNotes = (): Promise<Note[]> => (import.meta.env.DEV ? load() : (cache ??= load()));

/** 프로젝트 폴더별 노트. 최근에 쓴 프로젝트가 먼저 온다. */
export function byProject(notes: Note[]) {
  const groups = new Map<string, Note[]>();
  for (const note of notes) {
    const slug = note.id.split('/')[0];
    groups.set(slug, [...(groups.get(slug) ?? []), note]);
  }
  return groups;
}

/** 후속 노트가 아직 없는 의문 */
export const openQuestions = (notes: Note[]) =>
  notes.flatMap((note) => note.unknowns.flatMap((text, i) => (note.next.has(i + 1) ? [] : [{ note, text, item: i + 1 }])));
