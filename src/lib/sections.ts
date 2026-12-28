import type { SpriteName } from './sprites';

/** 책상 위 종이 세 장 — 좌우 버튼으로 이 순서대로 넘긴다 (첫 화면은 블로그) */
export const SECTIONS: { key: SectionKey; path: string; label: string; sprite: SpriteName }[] = [
  { key: 'blog', path: '/diary/', label: '블로그', sprite: 'quill' },
  { key: 'career', path: '/portfolio/', label: '취업', sprite: 'folder' },
  { key: 'trends', path: '/trends/', label: '트렌드 분석', sprite: 'chart' },
];

export type SectionKey = 'blog' | 'career' | 'trends';

/** 종이 안의 칸 — 칸마다 주소가 따로 있다. 맨 앞이 종이를 처음 폈을 때 보이는 칸 */
export const VIEWS: Record<Exclude<SectionKey, 'blog'>, { key: ViewKey; path: string; label: string }[]> = {
  career: [
    { key: 'portfolio', path: '/portfolio/', label: '포트폴리오' },
    { key: 'letter', path: '/cover-letter/', label: '자소서' },
    { key: 'jobs', path: '/jobs/', label: '채용 추천' },
  ],
  trends: [
    { key: 'game', path: '/trends/', label: '게임 트렌드' },
    { key: 'tech', path: '/tech/', label: '기술 트렌드' },
  ],
};

export type ViewKey = 'portfolio' | 'letter' | 'jobs' | 'game' | 'tech';

/** 책상 위에서 볼 수 있는 주소 전부 (sitemap · llms.txt) */
export const PAGES = [{ path: '/diary/', label: '블로그' }, { path: '/reading/', label: '기술 독서' }, ...VIEWS.career, ...VIEWS.trends];
