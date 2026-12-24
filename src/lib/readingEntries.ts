import { getCollection, type CollectionEntry } from 'astro:content';
import config from '../../config/reading.mjs';
import raw from '../data/reading.json';
import { buildReading } from './reading.mjs';

export interface ReadingPick {
  date: string; // 추천한 날
  source: string;
  title: string;
  url: string;
  published: string;
  titleKo: string;
  summary: string;
  points: string[];
  why: string;
  understood?: boolean; // 버튼으로 답한 것. 없으면 아직 답하지 않음
  answered?: string; // 답한 날
}

export interface ReadingReview {
  url: string;
  date: string; // 읽은 날
  title: string;
  entry: CollectionEntry<'reading'>;
}

/** 추천은 scripts/reading/run.mjs 가 오늘의 글에 답할 때마다, 감상문은 src/content/reading/*.md 에 손으로 */
export async function getReading() {
  const reviews: ReadingReview[] = (await getCollection('reading')).map((entry) => ({
    url: entry.data.url,
    date: entry.data.date.toISOString().slice(0, 10),
    title: entry.data.title,
    entry,
  }));
  return buildReading(raw.picks as ReadingPick[], reviews);
}

export const sourceName = (key: string) => config.sources.find((s) => s.key === key)?.name ?? key;
