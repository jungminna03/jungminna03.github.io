// AI 가 읽는 사이트 안내 (https://llmstxt.org) — 페이지 주소, 프로젝트 포폴 전문, 기술 일기 목록
import type { APIRoute } from 'astro';
import profile from '../../config/profile.mjs';
import { getDiary, getProjectDocs } from '../lib/content';
import { SECTIONS, TREND_VIEWS } from '../lib/sections';
import { formatDate, url } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const abs = (path: string) => String(new URL(url(path), site));
  const pages = [...SECTIONS.filter((s) => s.key !== 'trends'), ...TREND_VIEWS];
  const diary = await getDiary();
  const projects = [...(await getProjectDocs()).entries.values()];
  const doc = (body = '') =>
    body
      .replace(/^!\[.*$/gm, '') // 그림은 뺀다
      .replace(/\]\((\/[^)]*)\)/g, (_, path) => `](${new URL(path, site)})`)
      .replace(/^(#{1,4}) /gm, '##$1 ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const text = [
    `# ${profile.siteTitle}`,
    `> ${[profile.name, profile.headline].filter(Boolean).join(' · ')}. ${profile.intro}`,
    '## 페이지',
    pages.map((p) => `- [${p.label}](${abs(p.path)})`).join('\n'),
    '## 기술 일기',
    diary
      .map((e) => `- [${e.data.title}](${abs(`/diary/${e.id}/`)}): ${[formatDate(e.data.date), e.data.project, e.data.highlight].filter(Boolean).join(' · ')}`)
      .join('\n'),
    '## 프로젝트',
    ...projects.map((p) => `### ${p.data.project}\n\n${p.data.summary}\n\n${doc(p.body)}`),
  ].join('\n\n');
  return new Response(`${text}\n`);
};
