---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: AI 이미지 생성 서비스
summary: Emotive Play Lab 연구실 서버의 ComfyUI를 온라인에 공개해, 학과 학생들이 게임 에셋으로 쓸 이미지를 만들 수 있게 한 AI 이미지 생성 툴
sourceHash: b17072544f0be706
generatedAt: 2026-11-29
---

Emotive Play Lab에서 연구실 서버의 ComfyUI로 이미지 생성 툴을 만들어 제공했다. 학과 학생들이 게임 에셋으로 쓸 이미지를 만들 수 있게 하려는 목적이었다. 연구실 서버의 ComfyUI를 Tailscale Funnel로 공개했고, OrangeUI에 ComfyUI 앱 모드를 직접 렌더링해 프롬프트 입력의 한계를 보완했다.

## 신경 쓴 점

- ComfyUI의 앱 모드를 OrangeUI 안에 직접 렌더링했다 → OrangeUI의 단순한 프롬프트 입력을 보완했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- Tailscale Funnel로 로컬 연구실 서버를 온라인에 공개했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
- 오픈소스 프론트 OrangeUI를 채택하고 다중 작업·분석 기능을 넣었다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)

## 추가 경험

- 로컬 하드웨어 자원으로 서비스를 구축하는 과정을 이해했다 — [AI 이미지 생성 서비스](/diary/2026-11-24-ai-image-service/)
