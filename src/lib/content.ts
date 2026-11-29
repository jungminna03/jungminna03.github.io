import { getCollection, type CollectionEntry } from 'astro:content';
import { introOf, linkedNoteIds } from './projects.mjs';

/** 배포 빌드에서는 draft 를 숨기고, 로컬 개발 서버에서는 보여준다. 최신순. */
export async function getDiary() {
  const entries = await getCollection('diary', ({ data }) => import.meta.env.DEV || !data.draft);
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** buildPortfolio() 입력 형태로 변환 */
export const toPortfolioEntry = ({ id, data }: CollectionEntry<'diary'>) => ({
  id,
  title: data.title,
  date: data.date,
  tags: data.tags,
  project: data.project,
  summary: data.summary,
  period: data.period,
  team: data.team,
  role: data.role,
  links: data.links,
  skills: data.skills,
  highlight: data.highlight,
});

/** 프로젝트 포폴 (AI 가 만든 src/content/projects) → buildPortfolio() 의 docs */
export async function getProjectDocs() {
  const entries = await getCollection('projects');
  const docs = Object.fromEntries(
    entries.map((e) => [
      e.data.project,
      { summary: e.data.summary, intro: introOf(e.body ?? ''), linked: linkedNoteIds(e.body ?? '') },
    ]),
  );
  return { entries: new Map(entries.map((e) => [e.data.project, e])), docs };
}
