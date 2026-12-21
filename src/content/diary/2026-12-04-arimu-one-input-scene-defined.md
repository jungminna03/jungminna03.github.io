---
title: 입력을 하나로, 씬이 정의하게
date: 2026-12-04
project: Project Arimu
skills: [C++, Siv3D, Claude Code]
---

## 목표

R3Cpp와 프레임워크로 옮긴 다음 날, 의도대로 쓰고 있는지 점검했다. R3Cpp 자체는 정상이었다 (자체 점검 15개 통과, 끝난 뒤 남은 R3 객체 0). 어긋난 곳은 프레임워크 쪽이었다.

- 프레임워크의 `SceneContext`(씬 하나의 서비스: 리소스 · 사운드 · 입력 · UI)를 게임이 한 번도 쓰지 않았다. 코어 루프마다 만들어졌다가 그대로 버려졌다.
- 실제 입력은 게임 쪽 `GameInput`으로 들어왔다. 프레임워크 입력(`InputManager`)이 Submit · Cancel · Pause 셋만 내서, 이식할 때 옛 입력 클래스를 스트림으로만 바꿔 옆에 남긴 것이었다.

사용자는 세 가지를 짚었다.

1. 컨텍스트는 `SceneContext` 하나로 통일한다.
2. 게임에서 무엇을 쓰려면 씬이 미리 정의하는 구조여야 한다.
3. 입력은 입력이다. 게임 입력과 프레임워크 입력으로 나뉘어 있는 것부터 이상하다.

## 신경 쓴 점

### 프레임워크 입력을 "씬이 정의하는 입력"으로

프레임워크가 동작 셋을 미리 정해 두던 것을 없앴다. `Scene().input`은 키보드 · 마우스 · 게임패드를 다 받는 하나뿐인 입력이고, 씬이 자기가 쓸 입력을 `Construct`에서 정의한다.

```cpp
void StoryCoreLoop::Construct(ArimuFramework::SceneContext& scene)
{
	m_nextPressed = scene.input.Define(InputAssignment::DecideOrClick()); // Space · 클릭
	m_skipPressed = scene.input.Define(InputAssignment::Back());          // Esc · 우클릭
	m_clicked = scene.input.Define(InputAssignment::Click());             // 이름 「확인」 단추
}
```

| | 전 | 후 |
| --- | --- | --- |
| 입력 클래스 | 프레임워크 `InputManager` + 게임 `GameInput` | `Scene().input` 하나 |
| 동작 목록 | 모든 씬의 입력을 한 클래스에 고정 (슬롯 · 메뉴 · 대사 넘기기 …) | 씬이 `Define(키)`로 정의한 것만 있음 |
| 수명 | `GameInput`은 앱 내내 | 씬과 같이 끝남 |
| 코드로 누르기 | 게임 쪽 디버그 함수 (결정만) | `app.inputSimulator.Press(KeySpace)` (아무 키나) |
| 게임 컨테이너 | `GameContext` (AppContext 참조 + `GameInput`) | 없음. 코어 루프는 `~SetupArgs`와 `Scene()`만 받음 |

옛 구조에서는 한 키가 여러 스트림으로 차례로 나갔다. `D`는 1번 슬롯이면서 메뉴 오른쪽이었고, Esc는 눌린 키 스트림과 뒤로 스트림에 둘 다 나갔다. 그래서 일시 정지 창은 여는 것과 닫는 것을 같은 스트림으로 받아 같은 프레임에 닫히는 것을 피하고 있었다. 씬이 정의한 입력만 있으면 전투에는 메뉴 오른쪽이 아예 없고, "구독한 프레임의 누름은 무시"는 프레임워크가 스트림마다 걸어 준다.

키와 동작의 짝은 게임의 할당 표(`system/input/InputAssignment`) 한 곳에만 둔다. 마지막으로 쓴 디바이스(키보드 · 패드)만 씬을 넘어 이어져야 해서 `AppContext`에 두고, 씬에서는 `Scene().input.Device()`로 받는다.

결과: `GameInput` · `GameContext`를 지웠고, 코어 루프 셋(스토리 · 가챠 · 전투)의 생성자는 `~SetupArgs`만 받는다. 프레임워크 샘플과 게임을 사람 없이 돌려 R3Cpp 리포트에서 자체 점검 통과 · 오류 0 · 누수 0을 확인했다.

## 추가 경험

- 프레임워크가 모자랄 때 게임 쪽에 하나 더 만들면, 프레임워크 서비스는 만들어지기만 하고 안 쓰이는 채로 남는다. 모자란 쪽을 고치는 것으로 규칙을 정했다.
- 취소 소리는 MetaGame이 앱 전체에서 한 번 걸던 것을 코어 루프마다 "뒤로 → 취소 소리" 한 줄로 옮겼다. 입력이 씬 수명이 되면서 앱 수준에서 구독할 스트림이 없어졌기 때문이다.
