---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "STARSHIP : THE TRINITY"
summary: 기획자 1명, 프로그래머 3명, 그래픽 2명의 6인 팀이 전시회·공모전에 도전한 Unity 게임.
sourceHash: d1a98f61c1286ce3
generatedAt: 2026-12-03
---

6인 팀에서 ScriptableObject 기반 프레임워크와 시스템 개발을 맡았다. 컴파일 에러와 달리 DI 누락은 아무도 알려 주지 않아, 이를 더 편하고 눈에 보이게 하려 했다. 직접 만든 프레임워크는 실패했고, DI 라이브러리를 도입해 DI 누락 문제를 해결했다.

## 신경 쓴 점

<article class="point">

### DI 누락 문제 해결

- **목표** 컴파일 에러와 달리 아무도 알려 주지 않는 DI 누락을 더 편하고 눈에 보이게 하려 했다
- **방법**
  - DI 관리용 프레임워크를 직접 만들었지만 실패했다
  - DI 라이브러리를 찾아 도입했다
- **결과** **DI 라이브러리 도입으로 DI 누락 문제를 해결했다**

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

## 추가 경험

- 6인 팀에서 ScriptableObject 기반 프레임워크와 시스템 개발을 맡아 전시회·공모전에 도전했고 2025.12에 하차했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
