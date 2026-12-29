import type { CollectionEntry } from 'astro:content';
import data from '../data/algorithm.json';
import { withPosts } from './algorithm.mjs';

export interface ProblemPick {
  date: string; // 낸 날
  id: string;
  title: string;
  url: string;
  difficulty: number;
  gist: string;
  hints: string[];
  solved?: boolean; // 도장으로 답한 것. 없으면 아직 답하지 않음
  answered?: string; // 답한 날
  post?: CollectionEntry<'diary'>; // 내가 쓴 풀이
}

/** 문제는 scripts/algorithm/run.mjs 가 지금 문제에 답할 때마다 고른다. 맨 앞이 오늘의 문제 */
export const getProblems = (posts: CollectionEntry<'diary'>[]): ProblemPick[] => withPosts(data.picks as ProblemPick[], posts);
