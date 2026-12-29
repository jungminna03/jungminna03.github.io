// 오늘의 문제: 지금 문제(picks[0])에 답했으면 다음 문제를 고른다 → src/data/algorithm.json
// 실행: npm run algorithm — 답은 reading.yml 이 이슈 제목·본문을 ANSWER_TITLE · ANSWER_BODY 로 넘긴다.
import config from '../../config/algorithm.mjs';
import { PROBLEMS, problemName } from '../../src/lib/algorithm.mjs';
import { articleKey, parseAnswer } from '../../src/lib/reading.mjs';
import { aiEnabled } from '../lib/ai.mjs';
import { kstDate, readJson, warn, writeJson } from '../lib/util.mjs';
import { chooseProblem, fetchProblems, levelOf, readProblem, retryOf, writeHints } from './problems.mjs';

const today = kstDate();
const data = await readJson(config.data, { picks: [] });

// 답 — 다음 문제를 못 골라도 남도록 먼저 저장한다
const answer = parseAnswer({ algorithm: PROBLEMS }, process.env.ANSWER_TITLE, process.env.ANSWER_BODY);
if (process.env.ANSWER_TITLE && !answer) warn('이슈에서 답을 읽지 못했습니다.');
const answered = answer && data.picks.find((p) => articleKey(p.url) === articleKey(answer.url));
if (answered) {
  Object.assign(answered, { solved: answer.understood, answered: today });
  await writeJson(config.data, data);
  console.log(`· 답: ${problemName(answered)} — ${answered.solved ? '풀었음' : '못 풀었음'}`);
} else if (answer) warn('낸 적 없는 문제에 대한 답이라 건너뜁니다.');

const current = data.picks[0];
if (current && current.solved === undefined) console.log(`· 아직 답하지 않은 문제가 있습니다: ${problemName(current)}`);
else {
  const next = retry() ?? (await fresh());
  data.picks = [{ date: today, ...next }, ...data.picks.filter((p) => p.id !== next.id)];
  await writeJson(config.data, data);
  console.log(`✓ 오늘의 문제: ${problemName(next)} ${next.title} (난이도 ${next.difficulty})`);
}

/** 못 푼 문제를 다시. 실마리는 이미 있으니 AI 를 부르지 않는다 */
function retry() {
  const found = retryOf(data.picks, config.retryAfter);
  if (!found) return undefined;
  const { solved, answered: when, date, ...problem } = found;
  return problem;
}

async function fresh() {
  const level = levelOf(data.picks, config);
  const problem = chooseProblem(await fetchProblems(config.from), data.picks, level);
  if (!problem) throw new Error('더 낼 문제가 없습니다.');
  console.log(`· 낼 난이도 ${level}`);
  if (!aiEnabled()) warn('ANTHROPIC_API_KEY 가 없어서 실마리 없이 냅니다.');
  else {
    try {
      return { ...problem, ...(await writeHints(problem, await readProblem(problem), config)) };
    } catch (err) {
      warn(`실마리를 만들지 못해 문제만 냅니다: ${err.message}`);
    }
  }
  return { ...problem, gist: '', hints: [] };
}
