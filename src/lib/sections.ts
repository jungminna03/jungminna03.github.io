import type { SpriteName } from './sprites';

/** 책상 위 종이 — 선반에 이 순서대로 놓인다 (첫 화면은 블로그) */
export const SECTIONS: { key: SectionKey; path: string; label: string; sprite: SpriteName }[] = [
  { key: 'blog', path: '/diary/', label: '블로그', sprite: 'bundle' },
  { key: 'study', path: '/reading/', label: '공부', sprite: 'books' },
  { key: 'career', path: '/portfolio/', label: '취업', sprite: 'briefcase' },
  { key: 'trends', path: '/trends/', label: '트렌드 분석', sprite: 'scrolls' },
];

export type SectionKey = 'blog' | 'study' | 'career' | 'trends';

/** 종이 안의 칸 — 칸마다 주소가 따로 있다. 맨 앞이 종이를 처음 폈을 때 보이는 칸 */
export const VIEWS: Record<Exclude<SectionKey, 'blog'>, { key: ViewKey; path: string; label: string }[]> = {
  study: [
    { key: 'reading', path: '/reading/', label: '기술 독서' },
    { key: 'algorithm', path: '/algorithm/', label: '알고리즘' },
    { key: 'design', path: '/design-reading/', label: '기획/그래픽 독서' },
  ],
  career: [
    { key: 'portfolio', path: '/portfolio/', label: '포트폴리오' },
    { key: 'letter', path: '/cover-letter/', label: '자소서' },
    { key: 'jobs', path: '/jobs/', label: '채용 추천' },
    { key: 'resume', path: '/resume/', label: '이력서' },
  ],
  trends: [
    { key: 'game', path: '/trends/', label: '게임 트렌드' },
    { key: 'tech', path: '/tech/', label: '기술 트렌드' },
  ],
};

export type ViewKey = 'reading' | 'algorithm' | 'design' | 'portfolio' | 'letter' | 'jobs' | 'resume' | 'game' | 'tech';

/** 책상 위에서 볼 수 있는 주소 전부 (sitemap · llms.txt) */
export const PAGES = [{ path: '/diary/', label: '블로그' }, ...VIEWS.study, ...VIEWS.career, ...VIEWS.trends];
