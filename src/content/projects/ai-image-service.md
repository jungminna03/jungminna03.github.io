---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: AI 이미지 생성 서비스
summary: 연구실 GPU 서버의 ComfyUI 위에 만든 게임 에셋 이미지 생성 툴로, 화풍·포맷별 워크플로우 도구와 LLM이 워크플로우를 골라 그림을 뽑는 대화형 생성기 studio를 갖췄다.
sourceHash: e73cce69a4f88ec7
generatedAt: 2026-12-03
---

연구실 서버의 ComfyUI를 Tailscale Funnel로 공개하고, 포크한 OrangeUI 도구와 대화형 생성기 studio를 1인 개발로 만들었다. 학과 학생 공개가 목표이고 지금은 랩 내부에서 시험하고 있다. 프록시 모드와 Caddy 압축으로 ComfyUI 초기 다운로드를 29MB에서 7MB로 줄여 접속을 5초 안팎으로 만들고, 영상 모델과 직접 만든 ComfyUI 노드로 캐릭터 이미지 한 장에서 이음새 없는 스프라이트 애니메이션 시트를 뽑았다.

## 신경 쓴 점

<article class="point">

### 영상 모델로 스프라이트 시트 생성

- **목표** 캐릭터 이미지 한 장과 동작 지시로 게임에 바로 넣을 스프라이트 시트를 뽑는다
- **방법**
  - 캡처·한 프레임씩 생성·템플릿 세 방식은 모두 실패했다
  - 움직임은 이미지→영상 모델 MiniMax H3 I2V에 맡겼다
  - 루프 탐지·1회 동작·이펙트 제거를 노드 팩 dot_sprite로 만들었다
- **결과** **같은 스프라이트로 걷기·공격·춤 셋 다 제대로 나오는 것을 확인했다**

노트 · [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)

</article>

<article class="point">

### 서버 공개와 초기 로딩 단축

- **목표** 연구실 서버의 ComfyUI를 학교 밖에서도 브라우저만으로 쓰게 한다
- **방법**
  - Funnel·Cloudflare Tunnel·zrok 중 Funnel을 골랐다
  - Funnel은 도메인을 주고 클라이언트 설치가 필요 없다
  - 프록시 모드 병렬 전송과 Caddy 압축 프론트 서버를 뒀다
- **결과** **초기 다운로드가 29MB에서 7MB로 줄고 첫 접속이 5초 안팎이 됐다**

노트 · [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)

</article>

<article class="point">

### studio: 쓸수록 쌓이는 생성 고리

![studio 시작 화면 (Chainlit)](../diary/images/ai-image-service/studio-start.png)

- **목표** LLM 검증을 프론트와 ComfyUI 사이에 넣고, 같은 실수를 반복하지 않게 한다
- **방법**
  - 구조·규격 검사와 LLM 눈 심사를 거쳐 최대 5번 다시 한다
  - 교훈은 코드가 계산한 그래프 차이만 사실로 쓰게 했다
  - 패배가 쌓인 교훈은 퇴출하고 고쳐진 새 그래프는 서재에 저장한다

노트 · [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)

</article>

## 추가 경험

- ComfyUI-Nexus·그룹 노드·SwarmUI로는 학생 간 워크플로우 간섭을 막지 못해 동시 작업을 염두에 둔 OrangeUI를 골랐다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- OrangeUI를 포크해 App Mode 입력을 폼으로 가져오고 한글화했으며, 앞 단계 결과를 다음 단계 입력으로 넘기는 도구 트리를 넣었다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- Chainlit 결과 버튼으로 개선점 고르기와 고쳐졌는지 판정을 받아 사용자 피드백이 채팅 화면 안에서 이루어지게 했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- Chainlit이 잠깐 끊김에도 on_chat_end를 불러 결과 이미지가 오지 않던 문제를 대화를 비울 때만 연결을 지우게 바꿔 고쳤다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- 턴·시도·LLM 호출·교훈 적용을 모두 기록하고 대화를 턴별 타임라인으로 보는 도구와 버전 붙은 규칙 파일을 만들었다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- studio LLM 후보를 비교해 deepseek-v4.1-flash가 kimi-k3와 점수가 비슷하면서 비용 1/12, 호출 시간 절반인 것을 확인했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- Qwen 프레임 보정과 Qwen-Edit 키프레임 방식은 프레임 어긋남과 탑다운 캐릭터 재해석 문제로 버렸다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
