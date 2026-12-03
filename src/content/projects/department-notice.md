---
# 기술 노트(src/content/diary)로 AI 가 만든 파일. 그 프로젝트 노트가 바뀌면 npm run projects 가 덮어쓴다.
project: 학과 공지사항 웹/앱
summary: 학과 공지사항을 복도 디스플레이와 실습실 컴퓨터에 위젯으로 띄우는 웹 서비스와 Electron 위젯 앱
sourceHash: b80211e8cc0aa0d1
generatedAt: 2026-12-03
---

학과 공지사항 웹과 이를 감싼 Electron 위젯 앱을 1인 개발로 기획·디자인·개발했다. 학생들이 공지사항을 잘 읽지 않는 문제를 풀려고 시작했다. 이 문제를 복도 디스플레이·실습실 위젯 앱으로 풀고, Electron 위젯에 자동 업데이트를 붙였다.

## 신경 쓴 점

<article class="point">

### 공지를 위젯 앱으로 띄우기

![학과 공지사항 위젯 앱](../diary/images/portfolio/department-notice.png)

- **목표** 학생들이 공지사항을 잘 읽지 않는 문제를 풀려고 했다
- **방법**
  - 복도 디스플레이와 실습실 컴퓨터에 띄울 위젯 앱을 만들었다
  - 만든 웹을 Electron으로 감싸고 위젯용 최적화와 자동 업데이트를 붙였다

노트 · [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)

</article>

<article class="point">

### 재빌드 없는 위젯 원격 설정

- **목표** 학교 PC에 깔린 위젯을 인스톨러 재빌드 없이 바꿀 수 있게 하려 했다
- **방법**
  - 위젯이 켜질 때 GitHub의 widget-config.json을 읽어 오게 했다
  - 앱 업데이트는 electron-updater가 30분마다 Releases를 확인하게 했다
- **결과** **push 한 번이면 5분 안에 위젯 주소·창 크기·킬스위치가 바뀐다**

노트 · [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)

</article>

## 추가 경험

- 웹은 TypeScript와 Tailwind CSS로 만들고, DB는 Instant DB로 구독 과정을 단순화했다 — [학과 공지사항 웹/앱](/diary/2026-11-24-department-notice/)
