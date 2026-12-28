// 이력서를 채울 때 AI 에게 주는 근거 자료. 이미 사이트에 공개된 프로필 · 프로젝트 포폴 · 자소서를 글로 모은 것
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import profile from '../../config/profile.mjs';
import { getDiary, getProjectDocs } from '../lib/content';

const plain = (body = '') =>
  body
    .replace(/^!\[.*$/gm, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/\]\(\/[^)]*\)/g, ']')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export const GET: APIRoute = async () => {
  const { entries } = await getProjectDocs();
  const diary = await getDiary();
  const text = [
    `# 지원자\n이름: ${profile.name}\n직무: ${profile.headline}\n소개: ${profile.intro}\n지역: ${profile.location}\n이메일: ${profile.email}\n전화: ${profile.phone}`,
    `링크: ${Object.entries(profile.links).map(([name, href]) => `${name} ${href}`).join(', ')}\n포트폴리오: https://jungminna03.github.io/portfolio/`,
    `학력: ${profile.education.map((e) => [e.school, e.major, e.period].filter(Boolean).join(' ')).join(' / ')}`,
    `언어: ${profile.languages.map((l) => `${l.name} ${l.level}`).join(' / ')}`,
    `기술: ${profile.skillGroups.map((g) => `${g.name}: ${g.skills.join(', ')}`).join(' / ')}`,
    `# 프로젝트 기간 · 팀 · 역할\n${diary
      .filter((e) => e.data.period)
      .map((e) => `- ${[e.data.project ?? e.data.title, e.data.period, e.data.team, e.data.role, e.data.skills.join(', '), Object.entries(e.data.links).map(([name, href]) => `${name} ${href}`).join(', ')].filter(Boolean).join(' | ')}`)
      .join('\n')}`,
    ...[...entries.values()].map((e) => `# ${e.data.project}\n${e.data.summary}\n\n${plain(e.body)}`),
  ].join('\n\n');
  const letters = (await getCollection('letters')).map((letter) => ({
    lang: letter.id.endsWith('-ja') ? 'ja' : 'ko',
    text: `# ${letter.data.title}\n\n${plain(letter.body)}`,
  }));
  return Response.json({ text, letters });
};
