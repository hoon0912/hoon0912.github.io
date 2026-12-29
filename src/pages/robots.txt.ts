import { url } from '../lib/url';

export const GET = ({ site }: { site: URL }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(url('/sitemap.xml'), site).href}\n`);
