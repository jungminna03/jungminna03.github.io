// 기술 노트 → 프로젝트 포폴 (src/content/projects/<slug>.md)
//
//   npm run projects                       노트가 바뀐 프로젝트만 다시 만든다 (해시 비교)
//   npm run projects -- --force            전부 다시
//   npm run projects -- --project 퐁퐁샷     하나만 (해시 무시)
//
// GitHub Actions(portfolio.yml)가 노트가 바뀐 push 마다 돌린다.
import { execFileSync } from 'node:child_process';
import { readdir, readFile, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { aiEnabled, generateObject } from '../lib/ai.mjs';
import { loadDiary } from '../lib/diary.mjs';
import { kstDate, writeText } from '../lib/util.mjs';
import {
  buildProjectPrompt, groupProjects, hashProject, longCards, parseProjectFile, ProjectSchema, projectSlug, renderProjectFile, retryNote, unsupportedWords, validateResult,
} from './generate.mjs';

const DIR = 'src/content/projects';

const { values: args } = parseArgs({
  options: { force: { type: 'boolean', default: false }, project: { type: 'string' } },
});

/** 지금 있는 포폴 파일: 프로젝트 이름 → { file, sourceHash } */
async function existingFiles() {
  /** @type {Map<string, { file: string, sourceHash?: string }>} */
  const found = new Map();
  let files = [];
  try {
    files = (await readdir(DIR)).filter((f) => f.endsWith('.md'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  for (const file of files) {
    const meta = parseProjectFile(await readFile(join(DIR, file), 'utf8'));
    if (meta.project) found.set(String(meta.project), { file, sourceHash: meta.sourceHash });
  }
  return found;
}

/** 노트 파일이 git 에 처음 들어온 시각 (초). 같은 날 쓴 노트의 순서를 가린다. git 기록이 없으면 빈 Map */
function addedTimes() {
  /** @type {Map<string, number>} */
  const times = new Map();
  try {
    const log = execFileSync('git', ['log', '--diff-filter=A', '--format=@%ct', '--name-only', '--', 'src/content/diary'], { encoding: 'utf8' });
    let time = 0;
    // 최신 커밋부터 나오므로 덮어쓰면 가장 처음 들어온 시각이 남는다
    for (const line of log.split('\n')) {
      if (line.startsWith('@')) time = Number(line.slice(1));
      else if (line.endsWith('.md')) times.set(basename(line, '.md'), time);
    }
  } catch {
    console.log('git 기록 없음 — 같은 날 노트는 이름순');
  }
  return times;
}

const added = addedTimes();
const groups = groupProjects((await loadDiary()).map((e) => ({ ...e, addedAt: added.get(e.id.split('/').pop()) })));
const existing = await existingFiles();
const date = kstDate();

if (args.project && !groups.has(args.project)) {
  throw new Error(`'${args.project}' 프로젝트 노트가 없습니다. 있는 것: ${[...groups.keys()].join(', ')}`);
}

// 노트가 하나도 남지 않은 프로젝트(이름이 바뀐 경우 등)의 포폴은 지운다
if (!args.project) {
  for (const [name, { file }] of existing) {
    if (!groups.has(name)) {
      await rm(join(DIR, file));
      console.log(`- ${file} 삭제 ('${name}' 노트 없음)`);
    }
  }
}

const todo = [...groups]
  .filter(([name]) => !args.project || name === args.project)
  .map(([name, entries]) => ({ name, entries, hash: hashProject(entries) }))
  .filter(({ name, hash }) => args.force || args.project || existing.get(name)?.sourceHash !== hash);

if (todo.length === 0) {
  console.log('바뀐 프로젝트 없음');
  process.exit(0);
}
console.log(`다시 만들 프로젝트 ${todo.length}개: ${todo.map((t) => t.name).join(', ')}`);

if (!aiEnabled()) {
  console.log('ANTHROPIC_API_KEY 없음 — 포폴을 만들지 않고 끝냅니다');
  process.exit(0);
}

/** 스트림이 끊기는 등 일시적인 오류는 한 번 더 시도한다 (거절·잘림은 다시 해도 같으니 그대로 실패) */
async function generate(options) {
  try {
    return await generateObject(options);
  } catch (err) {
    if (/거절|max_tokens/.test(err.message)) throw err;
    console.log(`  ↻ ${err.message} — 한 번 더 시도합니다`);
    return generateObject(options);
  }
}

const failed = [];
for (const { name, entries, hash } of todo) {
  console.log(`\n● ${name} (노트 ${entries.length}개)`);
  try {
    const prompt = buildProjectPrompt(name, entries);
    let result = validateResult(await generate({ ...prompt, schema: ProjectSchema, effort: 'high' }), entries);
    // 노트에 없는 과장 표현(해결·개선 …)이나 한 화면을 넘는 긴 카드가 나오면 짚어 주고 한 번 다시 만든다
    const flagged = unsupportedWords(result, entries);
    const long = longCards(result);
    if (flagged.length || long.length) {
      if (flagged.length) console.log(`  ↻ 노트에 없는 표현: ${flagged.join(', ')} — 다시 만듭니다`);
      if (long.length) console.log(`  ↻ 긴 카드: ${long.join(', ')} — 다시 만듭니다`);
      result = validateResult(
        await generate({ ...prompt, prompt: prompt.prompt + retryNote(flagged, long), schema: ProjectSchema, effort: 'high' }),
        entries,
      );
      const still = unsupportedWords(result, entries);
      if (still.length) console.log(`::warning::${name}: 다시 만들어도 노트에 없는 표현이 남음 (${still.join(', ')})`);
      const stillLong = longCards(result);
      if (stillLong.length) console.log(`::warning::${name}: 다시 만들어도 긴 카드가 남음 (${stillLong.join(', ')})`);
    }
    // 같은 프로젝트의 기존 파일 이름을 유지한다 (가장 오래된 노트가 바뀌어도 주소가 그대로)
    const file = existing.get(name)?.file ?? `${projectSlug(entries)}.md`;
    await writeText(join(DIR, file), renderProjectFile({ name, hash, date, result, entries }));
    const shown = result.points.filter((p) => p.visual).length;
    console.log(`  ✓ ${file} — 신경 쓴 점 ${result.points.length}장 (그림·코드 ${shown}장) · 추가 경험 ${result.extras.length}줄`);
  } catch (err) {
    failed.push(name);
    console.error(`  ✗ ${name}: ${err.message}`);
  }
}

if (failed.length) {
  console.error(`\n실패 ${failed.length}개 (기존 파일 유지): ${failed.join(', ')}`);
  process.exit(1);
}
