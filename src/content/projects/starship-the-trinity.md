---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: "STARSHIP : THE TRINITY"
summary: 기획자 1명, 프로그래머 3명, 그래픽 2명의 6인 팀이 전시회·공모전에 도전한 Unity 게임이다.
sourceHash: 3c273a0ec2519a5c
generatedAt: 2026-12-03
---

6인 팀에서 ScriptableObject 기반 프레임워크와 시스템 개발을 맡았다. DI가 빠져도 아무도 알려 주지 않는 문제가 있었고, DI 라이브러리를 도입해 이 문제를 해결했다.

## 신경 쓴 점

<article class="point">

### DI 누락 문제를 라이브러리로 해결

- **목표** 컴파일 에러는 언어가 잡아 주지만, DI가 빠진 것은 아무도 알려 주지 않았다. DI 관리를 더 편하고 눈에 보이게 하려 했다
- **방법**
  - 처음에는 DI 관리를 위한 프레임워크를 직접 만들었지만 실패했다
  - 이후 DI 라이브러리를 찾아 도입했다
- **결과** **SO 기반 프레임워크에서 DI 누락 문제를 DI 라이브러리 도입으로 해결했다**

노트 · [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)

</article>

## 추가 경험

- 6인 팀으로 전시회·공모전에 도전했고, 2025.12에 하차했다 — [STARSHIP : THE TRINITY](/diary/2026-11-24-starship-the-trinity/)
