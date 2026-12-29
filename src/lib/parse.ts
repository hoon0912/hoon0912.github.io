/** 노트 본문을 칸별로 나누고 형식을 검사한다. */

export interface CodeBlock {
  kind: 'code';
  lang: string;
  code: string;
  /** 커밋이 고정된 원본 링크 */
  src?: string;
  repo?: string;
  commit?: string;
  path?: string;
  start: number;
  end: number;
  /** 실험일 때 실행한 환경 */
  env?: string;
  marks: Set<number>;
}
export interface Prose { kind: 'prose'; text: string }
export interface Evidence { claim: string; blocks: (CodeBlock | Prose)[] }
export interface Body { answer: string; evidence: Evidence[]; unknowns: string[] }

const FENCE = /^(`{3,}|~{3,})\s*(\S*)\s*(.*)$/;
const PINNED = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([0-9a-f]{40})\/([^#]+)#L(\d+)(?:-L(\d+))?$/;

type Line = { text: string; fenced: boolean };

/** 코드 블록 안의 #이나 -를 제목과 목록으로 오해하지 않도록 표시한다. */
function scan(body: string): Line[] {
  let open = '';
  return body.split(/\r?\n/).map((text) => {
    const fence = text.match(/^(`{3,}|~{3,})/)?.[1];
    if (open) {
      if (fence && fence.startsWith(open) && !text.slice(fence.length).trim()) open = '';
      return { text, fenced: true };
    }
    if (fence) open = fence;
    // 한 줄짜리 주석은 템플릿 안내문이므로 내용으로 치지 않는다.
    if (/^\s*<!--.*-->\s*$/.test(text)) return { text: '', fenced: false };
    return { text, fenced: Boolean(fence) };
  });
}

function split(lines: Line[], mark: string) {
  const parts: { heading: string; lines: Line[] }[] = [];
  const before: Line[] = [];
  for (const line of lines) {
    if (!line.fenced && (line.text + ' ').startsWith(mark + ' ')) {
      parts.push({ heading: line.text.slice(mark.length).trim(), lines: [] });
    } else (parts.at(-1)?.lines ?? before).push(line);
  }
  return { before, parts };
}

const join = (lines: Line[]) => lines.map((l) => l.text).join('\n').trim();

function parseMarks(meta: string) {
  const marks = new Set<number>();
  for (const part of meta.match(/\{([\d,\s-]+)\}/)?.[1].split(',') ?? []) {
    const [from, to = from] = part.split('-').map(Number);
    for (let n = from; n <= to; n++) marks.add(n);
  }
  return marks;
}

function parseBlocks(lines: Line[], where: string, errors: string[]) {
  const blocks: Evidence['blocks'] = [];
  for (let i = 0; i < lines.length; ) {
    const from = i;
    if (!lines[i].fenced) {
      while (i < lines.length && !lines[i].fenced) i++;
      const text = join(lines.slice(from, i));
      if (text) blocks.push({ kind: 'prose', text });
      continue;
    }
    const [, ticks, lang, meta] = lines[i++].text.match(FENCE)!;
    const isEnd = (t: string) => t.startsWith(ticks) && !t.replace(/[`~]/g, '').trim();
    while (i < lines.length && !isEnd(lines[i].text)) i++;
    if (i >= lines.length) errors.push(`${where}: 코드 블록이 닫히지 않았습니다.`);
    const code = lines.slice(from + 1, i).map((l) => l.text).join('\n');
    i++;

    const src = meta.match(/src="([^"]*)"/)?.[1];
    const pinned = src?.match(PINNED);
    const start = pinned ? Number(pinned[4]) : 1;
    const end = start + code.split('\n').length - 1;
    if (src && !pinned) {
      errors.push(`${where}: 코드 링크는 커밋 40자리와 줄 번호로 고정해야 합니다. GitHub에서 y 키를 눌러 복사하세요. (${src})`);
    }
    if (pinned && Number(pinned[5] ?? pinned[4]) !== end) {
      errors.push(`${where}: 링크는 ${pinned[4]}~${pinned[5] ?? pinned[4]}행인데 붙여 넣은 코드는 ${end - start + 1}줄입니다.`);
    }
    const marks = src && !pinned ? new Set<number>() : parseMarks(meta);
    for (const n of marks) {
      if (n < start || n > end) errors.push(`${where}: 강조할 ${n}행이 코드 범위(${start}~${end}행) 밖에 있습니다.`);
    }
    blocks.push({
      kind: 'code', lang: lang || 'plaintext', code, src, start, end, marks,
      repo: pinned?.[1], commit: pinned?.[2], path: pinned && decodeURIComponent(pinned[3]),
      env: meta.match(/env="([^"]+)"/)?.[1],
    });
  }
  return blocks;
}

function parseItems(lines: Line[], errors: string[]) {
  const items: string[] = [];
  for (const { text } of lines) {
    const item = text.match(/^(?:[-*]|\d+\.)\s+(.+)$/)?.[1];
    if (item) items.push(item.trim());
    else if (text.trim()) {
      if (items.length && /^\s/.test(text)) items[items.length - 1] += ' ' + text.trim();
      else errors.push(`"아직 모르는 것"은 의문마다 한 항목인 목록으로 써야 합니다. ("${text.trim().slice(0, 30)}")`);
    }
  }
  return items;
}

export function parseBody(body: string, errors: string[]): Body {
  const { before, parts } = split(scan(body), '##');
  const find = (name: string) => {
    const found = parts.filter((p) => p.heading === name);
    if (found.length > 1) errors.push(`"## ${name}" 칸이 ${found.length}개 있습니다.`);
    if (!found.length) errors.push(`"## ${name}" 칸이 빠졌습니다.`);
    else if (!join(found[0].lines)) errors.push(`"## ${name}" 칸이 비어 있습니다.`);
    return found[0]?.lines ?? [];
  };
  if (join(before)) errors.push('첫 번째 ## 칸보다 앞에 본문이 있습니다. 질문은 메타데이터 question에 쓰세요.');
  for (const p of parts) {
    if (!['답', '근거', '아직 모르는 것'].includes(p.heading)) errors.push(`알 수 없는 칸 "## ${p.heading}"이 있습니다.`);
  }

  const answer = join(find('답'));
  const evidenceLines = find('근거');
  const unknowns = parseItems(find('아직 모르는 것'), errors);

  const groups = split(evidenceLines, '###');
  if (join(groups.before) || (join(evidenceLines) && !groups.parts.length)) {
    errors.push('근거마다 무엇을 증명하는지 한 문장을 "### 제목"으로 먼저 써야 합니다.');
  }
  const evidence = groups.parts.map(({ heading, lines }, i) => {
    const where = `근거 ${i + 1}`;
    if (!heading) errors.push(`${where}: 무엇을 증명하는지 적은 제목이 비어 있습니다.`);
    const blocks = parseBlocks(lines, where, errors);
    if (!blocks.some((b) => b.kind === 'code' && (b.src || b.env))) {
      errors.push(`${where}: 커밋이 고정된 코드(src="...")나 실험(env="...")이 하나는 있어야 합니다.`);
    }
    if (!blocks.some((b) => b.kind === 'prose')) errors.push(`${where}: 설명이 빠졌습니다.`);
    return { claim: heading, blocks };
  });
  return { answer, evidence, unknowns };
}
