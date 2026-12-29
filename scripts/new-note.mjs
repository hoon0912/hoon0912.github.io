// 새 노트 템플릿을 만든다.
// 사용법: npm run new -- <프로젝트> <주소> [--from <이전 노트>[#의문 번호]]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseBody } from '../src/lib/parse.ts';

const usage = '사용법: npm run new -- Kafka linger-ms-default --from kafka/이전-노트#1';
const stop = (message) => { console.error(message); process.exit(1); };
const file = (id) => new URL(`../src/content/notes/${id}.md`, import.meta.url);

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { from: { type: 'string' } } });
} catch (error) {
  stop(`${error.message}\n${usage}`);
}
const [project, slug, ...rest] = args.positionals;
if (!project || !slug || rest.length) stop(usage);
const folder = project.trim().toLowerCase().replace(/\s+/g, '-');
const id = `${folder}/${slug}`;
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)) stop(`주소는 영문 소문자, 숫자, -만 쓸 수 있습니다: ${id}`);
if (existsSync(file(id))) stop(`이미 있는 노트입니다: src/content/notes/${id}.md`);

/** 이전 노트의 next에 새 노트를 적는다. 파일을 쓰기 전에 모두 확인한다. */
function linkFrom(from) {
  const [parent, number] = from.split('#');
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(parent) || !existsSync(file(parent))) stop(`이전 노트가 없습니다: ${parent}`);
  const text = readFileSync(file(parent), 'utf8');
  const [, meta, body] = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/) ?? stop(`이전 노트의 메타데이터를 읽지 못했습니다: ${parent}`);
  const { unknowns } = parseBody(body, []);
  const block = meta.match(/^next:[ \t]*\r?\n((?:[ \t]+.*(?:\r?\n|$))*)/m);
  if (/^next:[ \t]*\S/m.test(meta)) stop(`${parent}의 next를 여러 줄 형식으로 바꾼 뒤 다시 실행하세요.`);
  const used = new Set([...(block?.[1] ?? '').matchAll(/^\s*['"]?(\d+)['"]?\s*:/gm)].map((m) => Number(m[1])));
  const free = unknowns.map((_, i) => i + 1).filter((n) => !used.has(n));
  const item = number ? Number(number) : free.length === 1 ? free[0] : undefined;
  if (!free.includes(item)) {
    stop(free.length
      ? `어느 의문에서 이어지는지 번호를 붙이세요. 예: --from ${parent}#${free[0]}\n` + free.map((n) => `  ${n}. ${unknowns[n - 1]}`).join('\n')
      : `${parent}에 후속 노트가 없는 의문이 남아 있지 않습니다.`);
  }
  const row = `  ${item}: ${id}`;
  const newMeta = block
    ? meta.replace(block[0], () => `${block[0].trimEnd()}\n${row}\n`).trimEnd()
    : `${meta}\nnext:\n${row}`;
  return { parent, item, question: unknowns[item - 1], text: `---\n${newMeta}\n---\n${body}` };
}
const link = args.values.from ? linkFrom(args.values.from) : undefined;

const now = new Date();
const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
mkdirSync(new URL('.', file(id)), { recursive: true });
writeFileSync(file(id), `---
title:
question: ${link ? JSON.stringify(link.question.replace(/\`/g, '')) : ''}
project: ${project.trim()}
version: ""
date: ${date}
tags: []
lang: ko
---

## 답

<!-- 세 문장 이내 -->

## 근거

### 

<!-- 위 ###에는 이 근거가 답의 무엇을 증명하는지 한 문장으로 쓴다. 여기에는 코드에서 볼 곳을 설명한다. -->
<!-- src: GitHub에서 줄을 고르고 y 키를 누른 뒤 주소를 복사한다. {12,15-17}은 강조할 원본 줄 번호 -->
<!-- 실험이면 src 대신 env="실행 환경"을 쓰고 명령과 결과를 붙인다. -->

\`\`\`java src="" {}
\`\`\`

## 아직 모르는 것

<!-- 의문마다 한 항목 -->
`, { flag: 'wx' });
if (link) writeFileSync(file(link.parent), link.text);
console.log(`만들었습니다: src/content/notes/${id}.md`);
if (link) console.log(`연결했습니다: ${link.parent}의 ${link.item}번 의문 → ${id}`);
