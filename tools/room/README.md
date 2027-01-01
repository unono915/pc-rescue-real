# 컴퓨터실 빛 굽기

배경(학교 컴퓨터실)의 모양과 빛은 여기서 미리 계산해 `lib/room.js`(면마다 붙일 빛 그림 + 가구 모양)와 `lib/env.js`(물건에 비치는 방)에 담는다. 게임은 그 그림을 붙이기만 한다(`js/room3d.js`).

방을 바꾸고 싶을 때만 다시 돌린다. 블렌더 파이썬 모듈(`bpy`, 약 800MB)이 필요해서 따로 만든 환경에 깐다. `dump.py`·`env.py`·`lqip.py` 는 컴퓨터에 깔린 크롬을 쓴다.

```
python -m venv 어딘가/bvenv
어딘가/bvenv/Scripts/python -m pip install bpy==5.3.1 pillow
python -m pip install numpy pillow playwright

set PYTHONUTF8=1
python tools/room/tile.py                                   # 바닥 타일 무늬
python tools/room/dump.py                                   # 책상 모양 꺼내기(미리 보기용)
python tools/room/dump.py occ                               # 움직이는 선을 뺀 책상 모양(바닥 그늘용)
어딘가/bvenv/Scripts/python tools/room/room.py preview front,title,back 24 # 각도별 미리 보기 → out/pv-*.png
어딘가/bvenv/Scripts/python tools/room/room.py bake .25 pano,wall,furn,win,desk     # 출동 화면의 방(12코어에서 약 20분) → out/b-*.npy
어딘가/bvenv/Scripts/python tools/room/room.py bake .25 empty,map,wallm --seats     # 구역 지도의 방: 책상 여덟 개의 그늘까지(약 20분)
어딘가/bvenv/Scripts/python tools/room/pack.py                             # → lib/room.js
python tools/room/env.py                                    # → lib/env.js
python tools/lqip.py                                        # 준비 전에 보이는 흐린 그림
```

- 구운 값은 `out/` 에 남는다(약 55MB, 저장소에는 올리지 않는다). 남아 있으면 색감이나 밝기만 바꿀 때 `pack.py` 부터 하면 된다.
- 구역 지도의 자리를 옮기면 `room.py` 의 `seats` 도 `js/map3d.js` 의 `POS` 와 똑같이 고치고 다시 굽는다.
- 치수·창·가구·해의 방향은 `room.py` 위쪽에 있다. 좌표는 게임과 같다(1 = 1cm, y 가 위, +z 가 앉는 쪽).
- 걸레받이는 책상과 다른 색(회색)으로 둔다. 나무색이면 앞에서 볼 때 책상 뒤끝과 이어져 보인다. 의자는 지도와 출동 화면이 같은 학교 의자를 쓴다(`school`, parts/map.js 의 `P3.chair` 와 같은 치수).
- 가구는 책상 가운데(12, 0)에서 265cm 밖에 둔다. 그 안쪽 바닥은 또렷하게 덧그리는 자리라 가구가 가려진다.
- 카메라가 다니는 자리(x -310~411, z -200~402)에는 가구를 두지 않는다.
- 색감(노란 기)은 `pack.py` 의 `WB`, 밝기는 `room3d.js` 의 `ROOM.gain` 으로 맞춘다.
