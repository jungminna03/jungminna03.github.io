---
title: 학과 공지사항 웹/앱
date: 2026-11-24
project: 학과 공지사항 웹/앱
period: 2026.03 – 진행 중
team: 1인 개발
role: 기획·디자인·개발
cover: ./images/portfolio/department-notice.png
skills: [TypeScript, Tailwind CSS, Instant DB, Electron]
highlight: 학생들이 공지를 안 읽는 문제를 복도 디스플레이·실습실 위젯 앱으로 풀고, Electron 위젯에 자동 업데이트를 붙임
links:
  GitHub: https://github.com/jungminna03/epl-s1
---

![학과 공지사항 위젯 앱](./images/portfolio/department-notice.png)

Emotive Play Lab에서 학과 대상으로 혼자 만든 서비스. 학생들이 공지사항을 잘 읽지 않는 문제를 해결하려고 시작했다. 복도 디스플레이와 실습실 컴퓨터에 띄울 위젯 앱을 만들었다.

## 구성

- **웹:** TypeScript + Tailwind CSS. DB는 Instant DB로 구독 과정을 단순화했다.
- **위젯 앱:** 만든 웹을 Electron으로 감싸고 위젯용 최적화, 자동 업데이트 등을 붙였다.

## 추가 경험

- 학교 PC 에 깔린 위젯을 인스톨러 재빌드 없이 바꿀 수 있게, 위젯이 켜질 때 GitHub 의 `widget-config.json` 을 읽어 오게 했다. push 한 번이면 5분 안에 위젯 주소·창 크기·킬스위치가 바뀌고, 앱 업데이트는 electron-updater 가 30분마다 Releases 를 확인한다.

## 배운 것

어떤 언어·라이브러리·서비스를 고르느냐에 따라 구현 방향이 완전히 달라진다.

## 남은 일

- Instant DB가 구독 과정을 어떻게 단순화하는지 이해하기
