---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: AI 이미지 생성 서비스
summary: 연구실 서버의 ComfyUI로 학과 학생들이 게임 에셋용 이미지를 만들 수 있게 한 웹 이미지 생성 서비스
sourceHash: ded1645b79679a6a
generatedAt: 2026-11-29
---

Emotive Play Lab에서 학과 학생들이 게임 에셋으로 쓸 이미지를 만들 수 있게 연구실 서버의 ComfyUI로 생성 툴을 제공했다. 로컬 서버를 Tailscale Funnel로 온라인에 공개했다. OrangeUI에 ComfyUI 앱 모드를 직접 렌더링해 프롬프트 입력의 한계를 보완했다.

## 신경 쓴 점

- OrangeUI 안에 ComfyUI 앱 모드를 직접 렌더링했다 → OrangeUI의 단순한 프롬프트 입력을 보완했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- Tailscale Funnel로 연구실 로컬 서버를 온라인에 공개했다 → 학생들이 외부에서 생성 툴을 쓸 수 있게 했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- 오픈소스 프론트 OrangeUI를 채택하고 다중 작업·분석 기능을 넣었다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
