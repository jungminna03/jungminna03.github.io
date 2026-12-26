---
title: "UnityにおけるC#のGC Allocation（ヒープメモリ確保）パターンの紹介"
url: https://technote.qualiarts.jp/article/22
date: 2026-12-26
---

메모리 확보에 관한 글. 

당연한 얘기겠지만 List<T>쓸때 크기 딱 맞게 지정하면 필요없는 확보가 줄는 얘기부터 시작함(기본값4)

foreach할때 List를 그대로 쓰면 GetEnumerator를 사용하는 것으로 최적화가 돼서 메모리 확보를 안 함.
근데 이거를 IList를 쓰면 IEnumerator를 쓰게 돼서 Boxing을 해야해서 메모리 확보를 하게됨. 여기서 그냥 원형이 Object 배열이어도 IList로 변경하면 Boxing 절차를 걸치는거 같음

위에 내용은 잘은 모르겠지만 IList로 foreach를 돌리면 메모리 확보를 해야 하는거 같음. (근데 Boxing도 메모리 확보를 해야하나봄. 성능에 부담 주는 연산인건 알고 있었는데 이런 느낌인건가)

람다에서도 내부에 변수가 없으면 사용할때 메모리 확보가 안 나오는데, 변수가 있으면 메모리 확보가 나온다고 함. 클로져? 뭐시깽이 때문이라고는 하는데 잘 모르겠음 ㅎ

yield return, await할때도 메모리 확보가 되나봄. 이거를 안 되게 하는게 아마 UniTask인듯.

또 게임오브젝트 이름 찾는거 ~~.name; 이거 하는것도 메모리 확보 일어나봄; ㅋㅋ

그래서 
Reference Source(.net), SharpLab(c#?), UnityCsReference(유니티 C#) 이거로 메모리 확보 일어나는지 확인할 수 있다고 함. 나중에 성능 민감해지는 날이 오면 써야할듯
