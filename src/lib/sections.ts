import type { SpriteName } from './sprites';

/** 책상 위 종이 여섯 장 — 좌우 버튼으로 이 순서대로 넘긴다 (첫 화면은 기술 일기) */
export const SECTIONS: { key: SectionKey; path: string; label: string; sprite: SpriteName }[] = [
  { key: 'diary', path: '/diary/', label: '기술 일기', sprite: 'quill' },
  { key: 'portfolio', path: '/portfolio/', label: '포트폴리오', sprite: 'folder' },
  { key: 'letter', path: '/cover-letter/', label: '자소서', sprite: 'page' },
  { key: 'jobs', path: '/jobs/', label: '채용 추천', sprite: 'letter' },
  { key: 'trends', path: '/trends/', label: '트렌드 분석', sprite: 'chart' },
  { key: 'reading', path: '/reading/', label: '기술 독서', sprite: 'book' },
];

export type SectionKey = 'diary' | 'portfolio' | 'letter' | 'jobs' | 'trends' | 'reading';

/** 트렌드 분석 종이 안의 칸 — 칸마다 주소가 따로 있다 */
export const TREND_VIEWS: { key: TrendView; path: string; label: string }[] = [
  { key: 'game', path: '/trends/', label: '게임 트렌드' },
  { key: 'tech', path: '/tech/', label: '기술 트렌드' },
];

export type TrendView = 'game' | 'tech';
