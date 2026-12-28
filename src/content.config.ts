import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 기술 일기 — src/content/diary/*.md */
const diary = defineCollection({
  loader: glob({ base: './src/content/diary', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      description: z.string().optional(),
      tags: z.array(z.string()).default([]),
      // ↓ 적어두면 포트폴리오·자소서로 자동 변환된다 (모두 선택)
      project: z.string().optional(), // 포트폴리오에서 프로젝트별로 묶임
      skills: z.array(z.string()).default([]), // 기술 스택 집계 · 공고 매칭
      highlight: z.string().optional(), // 한 줄 성과 → '핵심 성과' · 자소서 근거
      // ↓ 프로젝트 소개 — 그 프로젝트의 첫 노트(프로젝트 노트)에 적는다. 포트폴리오 카드에 그대로 나온다
      summary: z.string().optional(), // 한 줄 정의: 장르·플랫폼·무엇을 하는 것인지
      period: z.string().optional(), // 프로젝트 기간 (예: '2023.03 – 2023.12'). 없으면 일기 날짜로 계산
      team: z.string().optional(), // 팀 규모 (예: '1인 개발', '9인 이상')
      role: z.string().optional(), // 내가 맡은 일 (예: '프로그래밍 전반')
      cover: image().optional(), // 카드 이미지 (예: ./images/portfolio/deadlands.png)
      links: z.record(z.string(), z.url({ protocol: /^https?$/ })).default({}), // 결과물 링크 (예: { Steam: 'https://…', 영상: 'https://…' })
      draft: z.boolean().default(false), // true 면 배포 사이트·포트폴리오에서 숨김
    }),
});

/** 프로젝트 포폴 — src/content/projects/*.md. 기술 노트로 AI 가 만든다 (npm run projects). 손으로 쓰지 않는다 */
const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: z.object({
    project: z.string(), // 노트의 project 와 같은 이름
    summary: z.string(), // 한 줄 정의
    sourceHash: z.string(), // 만들 때 쓴 노트들의 해시
    generatedAt: z.coerce.date(),
  }),
});

/** 자소서 — src/content/letters/*.md. 회사마다 한 파일, 손으로 쓴다 (AI 가 덮어쓰지 않는다) */
const letters = defineCollection({
  loader: glob({ base: './src/content/letters', pattern: '*.md' }),
  schema: z.object({
    title: z.string(), // 회사 이름
  }),
});

/** 자소서 메모 — src/content/letters/notes/*.md. 특강·작성 요령처럼 자소서를 쓰며 볼 것. 자소서 종이의 자소서들 아래에 나온다 */
const letterNotes = defineCollection({
  loader: glob({ base: './src/content/letters/notes', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
  }),
});

/** 기술 독서 · 기획/그래픽 독서의 감상문 — src/content/reading/*.md. 글 하나에 한 파일. 파일이 있으면 그 글은 읽은 글이 된다 */
const reading = defineCollection({
  loader: glob({ base: './src/content/reading', pattern: '*.md' }),
  schema: z.object({
    title: z.string(), // 글 제목
    url: z.url({ protocol: /^https?$/ }), // 글 주소 — 추천한 글과 이 주소로 짝을 맞춘다
    date: z.coerce.date(), // 읽은 날
    shelf: z.enum(['tech', 'design']).default('tech'), // 어느 독서인지 (config/reading.mjs)
  }),
});

export const collections = { diary, projects, letters, letterNotes, reading };
