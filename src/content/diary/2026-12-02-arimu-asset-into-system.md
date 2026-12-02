---
title: 그림 코드(asset)를 system 폴더로 옮기기
date: 2026-12-02
project: Project Arimu
skills: [C++, Siv3D]
---

## 목표

`src/asset/`은 그림 파일 경로를 정하고, 읽고, 그리는 코드 모음이었다. 사용자는 이 폴더를 보고 "시스템에 들어가야 하는 내용들 아님?"이라고 짚었다. 같이 쓰는 기반 폴더가 둘로 나뉘어 경계가 흐린 것을 바로잡는 것이 목표였다.

## 방법

먼저 asset이 따로 있어야 할 까닭이 있는지 봤다.

- 소리는 이미 `system/audio/`에 있었다. 경로 · 읽기 · 틀기 · 파일이 없으면 넘어가기까지 맡는다. asset은 같은 일을 그림으로 하는 코드였다.
- `system/fx/`(이펙트 시트)와 `system/animation/`(유닛 시트)도 이미 그림 파일을 다뤘다.
- 두 폴더가 서로를 불렀다. asset의 `UiSkin`은 `system/ui/`를 include하고, `system/ui` · `fx` · `debug`는 다시 asset을 include했다.

그래서 하는 일에 따라 둘로 나눠 옮겼다.

| 전 | 후 | 하는 일 |
| --- | --- | --- |
| `asset/ArtAssets` · `Backdrop` · `CharacterArt` | `system/art/` | 그림 경로 · 읽기 · 그리기 (`system/audio/`와 짝) |
| `asset/UiSkin` · `PixelText` | `system/ui/` | UI 꾸미기 (색 · 패널 · 글자 · 게이지 · 도트 숫자) |

`git mv`로 옮겨서 파일 이력을 남겼다. include 경로는 바이트 단위로 바꿔서 소스의 BOM과 CRLF를 그대로 뒀다. 빌드는 `src/**/*.cpp`를 모으는 CMake glob이라 고칠 것이 없었다.

## 결과

- 최상위 기반 폴더가 `event/ · system/ · utils/` 셋이 됐다. 리소스를 읽고 그리는 코드는 그림이든 소리든 `system/` 아래에 있다.
- `UiSkin`과 `system/ui/`가 서로 부르던 것이 같은 폴더 안의 일이 됐다.
- 옛 아웃게임에서 넘어온 안 쓰는 그림 함수(횡스크롤 세계 · 마을 사람 시트 · 파티장 그림자 등)는 이번에 지우지 않았다. 지울지는 리팩토링 때 정한다.
