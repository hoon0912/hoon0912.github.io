import { getNotes, noteUrl, plain } from '../lib/notes';
import { getPosts, postUrl } from '../lib/posts';
import { url } from '../lib/url';
import { site } from '../site';

const xml = (text: string) => text.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);

export async function GET({ site: origin }: { site: URL }) {
  const full = (path: string) => new URL(url(path), origin).href;
  const items = [
    ...(await getPosts()).map((p) => ({ title: p.title, text: p.description, link: full(postUrl(p.id)), date: p.date })),
    ...(await getNotes()).map((n) => ({ title: n.question, text: plain(n.answer), link: full(noteUrl(n.id)), date: n.date })),
  ].sort((a, b) => +b.date - +a.date).slice(0, 30);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${xml(site.name)}</title><link>${full('/')}</link><description>${xml(site.intro)}</description><language>ko</language>
<atom:link href="${full('/rss.xml')}" rel="self" type="application/rss+xml"/>
${items.map((i) => `<item><title>${xml(i.title)}</title><link>${i.link}</link><guid>${i.link}</guid><pubDate>${i.date.toUTCString()}</pubDate><description>${xml(i.text)}</description></item>`).join('\n')}
</channel></rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
