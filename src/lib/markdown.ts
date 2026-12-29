import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { url } from './url';

const processor = createSatteriMarkdownProcessor();

export async function renderMarkdown(text: string) {
  const { code } = await (await processor).render(text);
  return code.replace(/(href|src)="\/(?!\/)/g, (_, attr) => `${attr}="${url('/')}`);
}

/** 제목이나 목록 항목처럼 문단 태그가 필요 없는 한 줄 */
export const renderInline = async (text: string) => (await renderMarkdown(text)).trim().replace(/^<p>([\s\S]*)<\/p>$/, '$1');
