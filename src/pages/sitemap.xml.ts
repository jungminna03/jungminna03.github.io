import type { APIRoute } from 'astro';
import { getDiary } from '../lib/content';
import { SECTIONS, TREND_VIEWS } from '../lib/sections';
import { url } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const paths = new Set(['/', ...SECTIONS.map((s) => s.path), ...TREND_VIEWS.map((v) => v.path)]);
  for (const entry of await getDiary()) paths.add(`/diary/${entry.id}/`);
  const items = [...paths].map((path) => `  <url><loc>${new URL(url(path), site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
