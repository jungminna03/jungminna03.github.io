---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 학과 공지사항 웹/앱
summary: 학과 공지사항을 복도 디스플레이와 실습실 컴퓨터에 위젯으로 띄우는 웹 서비스와 Electron 위젯 앱
sourceHash: 9f756618fe71872c
generatedAt: 2026-12-01
---

Emotive Play Lab에서 학과 대상 공지사항 웹과 위젯 앱을 1인 개발로 기획·디자인·개발했다. 학생들이 공지사항을 잘 읽지 않는 문제를 해결하려고 시작했다. 이 문제를 복도 디스플레이·실습실 위젯 앱으로 풀고, Electron 위젯에 자동 업데이트를 붙였다.

## 신경 쓴 점

- 웹은 TypeScript와 Tailwind CSS로 만들고 DB는 Instant DB를 썼다 → 구독 과정을 단순화했다 — [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)
- 만든 웹을 Electron으로 감싸 위젯 앱으로 만들고 위젯용 최적화와 자동 업데이트를 붙였다 — [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)
- electron-updater가 30분마다 GitHub Releases를 확인해 앱을 업데이트하게 했다 — [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)

## 추가 경험

- 위젯이 켜질 때 GitHub의 widget-config.json을 읽어 오게 했다 → 인스톨러 재빌드 없이 push 한 번이면 5분 안에 학교 PC 위젯의 주소·창 크기·킬스위치가 바뀐다 — [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)
