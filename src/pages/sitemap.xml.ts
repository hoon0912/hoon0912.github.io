import { byProject, getNotes, noteUrl } from '../lib/notes';
import { getPosts, postUrl } from '../lib/posts';
import { url } from '../lib/url';

export async function GET({ site }: { site: URL }) {
  const notes = await getNotes();
  const pages: [string, Date?][] = [
    ['/'], ['/notes/'], ['/posts/'], ['/about/'],
    ...[...byProject(notes).keys()].map((slug): [string] => [`/notes/${slug}/`]),
    ...notes.map((n): [string, Date] => [noteUrl(n.id), n.date]),
    ...(await getPosts()).map((p): [string, Date] => [postUrl(p.id), p.date]),
  ];
  const rows = pages.map(([path, date]) =>
    `<url><loc>${new URL(url(path), site).href}</loc>${date ? `<lastmod>${date.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
