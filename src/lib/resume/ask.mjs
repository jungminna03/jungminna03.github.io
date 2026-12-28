// 양식의 빈칸에 무엇을 쓸지 Claude 에게 묻는다. 브라우저에서 내 API 키로 바로 부른다.
// 공개된 자료(프로필 · 포폴 · 자소서)만 보내고, 생년월일 · 주소 같은 값은 자리표시로만 주고받는다 (mine.mjs)
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { TOKENS } from './mine.mjs';

const MODEL = 'claude-opus-5-6';

const Answer = z.object({
  fileName: z.string().describe('확장자를 뺀 파일 이름. 학교명 · 이름을 넣으라는 자리가 있으면 채우고, 없으면 그대로'),
  blanks: z.array(
    z.object({
      id: z.string().describe('양식에 적힌 칸 번호 그대로'),
      label: z.string().describe('무엇을 적는 칸인지 한국어로 짧게 (예: 학교명, 지원 동기)'),
      source: z.enum(['fact', 'draft', 'blank']),
      value: z.string().describe('칸에 들어갈 글 전체. source 가 blank 면 빈 글'),
    }),
  ),
});

const SYSTEM = `이력서 · 엔트리시트(ES) 양식에서 지원자가 적을 칸을 찾아, 근거 자료로 채운다.

양식 읽기
- 양식은 칸마다 번호가 붙은 글로 주어진다. 워드는 문단이 p, 표의 칸이 c 로 시작한다. PDF 는 쪽마다 칸의 위치와 크기(pt)가 함께 있고, 쪽 그림도 준다.
- 지원자가 적을 칸만 돌려준다. 이름표, 질문, 안내문, 회사가 적는 칸은 돌려주지 않는다.
- 질문 바로 뒤의 큰 빈칸은 그 질문의 답을 적는 칸이다. (例) 같은 보기 글이 든 칸도 답을 적는 칸이고, 보기 글은 답으로 통째로 바뀐다.
- 워드에서 이름표와 적을 자리가 한 칸이나 한 문단에 있으면(氏名：　　, 　年　月　日) 이름표와 틀까지 넣어 그 칸의 글 전체를 다시 쓴다. PDF 는 인쇄된 글 옆의 빈자리에 얹으니 새로 쓸 글만 적는다.
- 체크칸과 고르기는 해당하는 칸에만 ✓ 를 적는다. 목록에서 고르는 칸은 보기 중 하나를 그대로 적는다.

값
- 아래 자리표시에 해당하는 개인 정보는 반드시 자리표시로 적는다. 실제 값은 모르며, 추측하거나 빈칸으로 두지 않는다. 자리표시는 글 가운데에 넣어도 된다: {birth.y}年{birth.m}月{birth.d}日
${TOKENS.map(([token, label]) => `  {${token}} ${label}${{ 'birth.era': ' — 일본 연호와 연도 (平成13)', 'name.ja': ' — 일본 양식의 氏名 칸', age: ' — 만 나이' }[token] ?? ''}`).join('\n')}
- 이름(한국어), 학교, 전공, 이메일, 전화처럼 근거 자료에 있는 값은 그대로 쓴다. 양식의 언어로 옮기되 고유명사는 자료의 표기를 따른다.
- 근거 자료에도 자리표시에도 없는 것은 지어내지 않는다. source 를 blank 로 하고 비워 둔다. 좋아하는 게임, 취미, 성적, 수상처럼 지원자만 아는 것이 그렇다.
- 오늘 날짜는 주어진 값을 쓴다.

글 쓰는 칸
- 자소서에 같은 것을 묻는 답이 있으면 그 글을 쓴다. 분량이나 회사에 맞춰 줄이거나 고칠 수 있다.
- 없으면 근거 자료에 있는 경험만으로 새로 쓴다. 자료에 없는 동기, 감정, 수치를 만들지 않는다. 회사에 대해 모르는 것을 아는 척하지 않는다.
- 지원자가 직접 말하는 글로 쓴다. 요약 제목을 달거나 클래스 이름을 늘어놓지 않는다. 무엇을 왜 그렇게 했고 어떻게 됐는지를 적는다.
- 글자 수 제한이 있으면 지키고, 없으면 칸 크기에 맞는 분량으로 쓴다. 일본어 글은 です・ます 로 통일한다.

source
- fact: 자료의 값이나 자소서의 글을 그대로 쓰거나 옮긴 것, 자리표시
- draft: 자료를 근거로 새로 쓴 글
- blank: 자료에 없어서 비워 둔 것`;

/**
 * @param {import('@anthropic-ai/sdk').default} client
 * @param {{ name: string, outline: string, images?: string[], facts: { text: string, letters: { lang: string, text: string }[] }, today: string }} form images 는 쪽 그림 (JPEG base64)
 * @returns {Promise<import('zod').infer<typeof Answer>>}
 */
export async function ask(client, { name, outline, images = [], facts, today }) {
  const lang = /[ぁ-んァ-ヶ]/.test(outline) ? 'ja' : 'ko';
  const letters = facts.letters.filter((letter) => letter.lang === lang);
  const { parse, ...format } = betaZodOutputFormat(Answer);
  const request = () =>
    client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32_000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format },
        system: SYSTEM,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: `<자료>\n${facts.text}\n</자료>\n\n<자소서>\n${(letters.length ? letters : facts.letters).map((letter) => letter.text).join('\n\n')}\n</자소서>` },
              ...images.map((data) => /** @type {const} */ ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })),
              { type: 'text', text: `오늘: ${today}\n파일 이름: ${name}\n\n<양식>\n${outline}\n</양식>\n\n이 양식에서 지원자가 적을 칸을 모두 찾아 채워 줘.` },
            ],
          },
        ],
      })
      .finalMessage();
  let message = await request();
  // 드물게 스키마를 못 지키고 멈춘다. 같은 요청을 다시 보내면 되는 일이 많다
  if (message.stop_reason === 'schema_enforcement_failed') message = await request();
  if (message.stop_reason !== 'end_turn') throw new Error({ refusal: 'AI 가 이 양식은 채우지 않겠다고 했어요', max_tokens: '양식이 너무 길어요' }[message.stop_reason ?? ''] ?? '답을 끝까지 받지 못했어요');
  const text = message.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
  return parse(text);
}
