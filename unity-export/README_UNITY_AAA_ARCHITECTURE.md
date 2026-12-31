# Table Tennis 3D — Unity 6 (HDRP) PC AAA Migration Blueprint

PC 단독 고사양 환경을 전제로 **Unity 6 (6000.x) + High Definition Render Pipeline (HDRP)** 기반의 AAA 스포츠 시뮬레이션으로 본 웹 프로토타입을 이식하기 위한 아키텍처 문서와 핵심 C# 코드·실데이터 패키지입니다.

---

## 1. 패키지 구성 (`/unity-export/`)

| 경로 | 역할 |
| --- | --- |
| `README_UNITY_AAA_ARCHITECTURE.md` | Unity 6 HDRP 프로젝트 세팅, 렌더링·애니메이션·오디오·UI 설계 및 임포트 가이드 |
| `Data/game_data_export.json` | 웹 프로토타입(`public/index.html`)에서 추출한 실제 블레이드·러버·공·꼬리·AI 스타일·투어·챌린지·물리 상수 데이터 |
| `extract_data.mjs` | 웹 프로토타입 데이터를 언제든 `Data/game_data_export.json`으로 재추출하는 동기화 스크립트 |
| `Scripts/TableTennisPhysics.cs` | ITTF 규격(`2.74m × 1.525m × 0.76m`) 3D 비행·마그누스 회전 곡선·공기저항·테이블 반발/스핀 킥·네트 충돌 물리 |
| `Scripts/TimingShotController.cs` | 회전 판독 기반 타이밍 윈도우(`MISREAD_PERFECT = 0.45`), 연속 정확도 보상, 드라이브/커트/플릭/스매시/너클 타구 제어 |
| `Scripts/EquipmentStats.cs` | 블레이드·러버·커스텀 조립·러버 마모/클리닝·JSON 임포터 ScriptableObject 아키텍처 |
| `Scripts/OpponentAIController.cs` | 6종 실전 플레이스타일(양핸드 루퍼, 롱핌플 수비, 숏핌플 속공, 변칙·안티, 일펜 포핸드, 서브 마술사) 및 동적 난이도 AI |
| `Scripts/MatchRuleEngine.cs` | 5/11/21점제, 듀스, 2구 서브 교대, Bo1/Bo3/Bo5, 스토리·월드 투어·연승 타워·아케이드 룰 훅 |

---

## 2. 권장 Unity 프로젝트 스펙 (PC-Only AAA)

- **Engine**: Unity 6 (6000.0 LTS 이상) — **High Definition Render Pipeline (HDRP)**
- **Target**: Windows 10/11 x64 (`DirectX 12` / `Vulkan`), 120–240Hz 고주사율 지원, DLSS 3.5 / FSR 3.1 업스케일링
- **Core Packages**:
  - `com.unity.render-pipelines.high-definition` (HDRP Volumetric Fog, Screen Space Global Illumination, Ray-Traced Reflections)
  - `com.unity.inputsystem` (저지연 폴링 — 1000Hz 마우스/게임패드 스윙 타이밍 대응)
  - `com.unity.cinemachine` (중계 방송 카메라, 리플레이 슬로우모션, 랠리 다이내믹 추적)
  - `com.unity.animation.rigging` (발/골반/체중이동 + Two-Bone IK 라켓 임팩트 정확 접합)
  - `com.unity.ui` (UI Toolkit — 본 웹 UI의 방송 스타일 레이아웃을 UXML/USS로 네이티브 전환)
  - **Audio**: FMOD Studio 또는 Wwise (테이블 위치별 목재 공명, 러버 마찰음, 관중석 3D 리버브)

---

## 3. 비주얼 · HDRP 아레나 파이프라인

1. **ITTF 프로 경기장 조명 (WTT / 올림픽 중계 톤)**
   - **Key Overhead Area Lights**: 테이블 상단 4.2m 위치에 `Area Light (Rectangle)` 2기 배치 (`5600K`, High Intensity)로 테이블 상판과 선수 어깨에 선명한 하이라이트 형성.
   - **Volumetric Fog + Arena Spotlights**: 관중석은 어두운 옵시디언 톤(`Exposure EV -1.8`)으로 억제하고, 코트 중앙에만 부드러운 볼류메트릭 라이트 빔 적용.
   - **PBR 재질 분리**:
     - **테이블 상판**: Matte Coating (`Smoothness 0.28–0.36`, Clear Coat 0.15, 미세 볼 자국 러프니스 맵).
     - **라켓 러버**: 점착(Tacky, Clear Coat 0.45) / 텐션(Tensor, Micro-grain Normal) / 핌플(Pips, Parallax Occlusion Mapping 돌기).
     - **40+ ABS 공**: Subsurface Scattering(SSS) 미세 투과 + 구형 로고 스핀 시인성 강화.
2. **Post-Processing Volume**
   - `ACES` Tonemapping, 미세한 `Bloom` (Intensity `0.15`, Threshold `1.4` — 형광 번짐 금지), `Motion Blur` (공·라켓에만 Object Motion Vector 활성화), `Depth of Field` (로비·리플레이 전용).

---

## 4. 캐릭터 모션 & 실제 탁구 풋워크 설계

웹 프로토타입에서 검증된 **실제 프로 탁구 풋워크(넓은 베이스 스탠스, 크로스오버/사이드 셔플, 상·하체 체중 선행 이동)**를 Unity AAA 수준으로 끌어올립니다.

1. **Base Locomotion (Motion Matching / Blend Tree)**
   - 2D Velocity Blend Tree (`LateralVel`, `ForwardVel`) + 2~3단계 **Side Shuffle / Crossover Step** 모캡 클립 사용 (잔발 연타 금지 — 실제 보폭 기반 1~2스텝 이동).
   - **Pre-Anticipation**: 상대 타구 직후 공의 예상 바운드 지점을 계산해 타구 0.28초 전에 하체 골반과 디딤발이 먼저 이동 완료.
2. **Upper-Body Swing + Animation Rigging IK**
   - 하체 이동 레이어 위에 상체 스윙(포핸드 루프, 백핸드 드라이브, 커트, 치키타 플릭, 스매시, 5종 서브) 아바타 마스크 블렌딩.
   - 임팩트 전후 ±60ms 구간에서 `TwoBoneIKConstraint`로 라켓 헤드 중심을 실제 공의 `ContactPoint`에 정확히 정렬하고, `MultiAimConstraint`로 라켓 면 각도(드라이브 닫힘 / 커트 열림)를 물리 벡터와 동기화.
3. **Hit-Stop & Contact Frame Freeze**
   - 강타(Perfect Drive / Smash) 시 물리 시뮬레이션 타임스케일을 25~45ms 정지시키되, 카메라 미세 셰이크와 러버 스파크/공 압축 셰이더(`SphereSquash`)를 재생해 손맛 극대화.

---

## 5. 메뉴 계층 & PC 방송 UI (UI Toolkit)

웹 프로토타입에서 개편된 **2단계 깔끔한 메뉴 계층**을 그대로 Unity UI Toolkit(`UXML` + `USS`)으로 옮깁니다.

- **메인 화면 좌측 내비게이션**
  - **스토리 모드** (Primary Hero 카드)
  - **랭크전** (Competitive Wide 카드)
  - **2×2 모드 허브**: `도전 · 투어` / `대전하기` / `아케이드` / `연습하기`
  - **하단 유틸리티 독**: `내 라켓`, `상점`, `설정`
- **서브 메뉴 매핑**
  - `도전 · 투어`: 월드 투어 / 연승 타워 / 특수 챌린지
  - `대전하기`: 컴퓨터와 대전 / 친구와 대전(Steam P2P / Netcode for GameObjects) / 로컬 2인 대전
  - `아케이드`: 랠리 버티기 / 테이블 서바이벌 / 타깃 블리츠 / 서브 스나이퍼
  - `연습하기`: 튜토리얼 / 로봇 연습 / 게임 설명

---

## 6. Unity Editor 임포트 순서 (Step-by-Step)

1. Unity Hub에서 **Unity 6 (HDRP 3D Template)** 프로젝트를 생성합니다.
2. `unity-export/Scripts/*.cs` 파일 5개를 Unity 프로젝트의 `Assets/Scripts/Core/`로 복사합니다.
3. `unity-export/Data/game_data_export.json` 파일을 `Assets/Resources/GameData/game_data_export.json`으로 복사합니다.
4. 빈 씬에 `TableRoot`(ITTF 규격 `2.74 × 1.525 × 0.76m`)와 `Ball` 오브젝트를 생성하고 `TableTennisPhysics` 컴포넌트를 부착합니다.
5. `MatchManager` 오브젝트에 `MatchRuleEngine`, `TimingShotController`, `OpponentAIController`를 추가하고, `EquipmentDatabaseLoader.LoadFromResources()`를 호출해 30+종의 실제 블레이드·러버·AI 프리셋 데이터를 즉시 바인딩합니다.
6. 웹 프로토타입의 밸런스 데이터를 수정한 뒤 Unity로 다시 동기화하려면 프로젝트 루트에서 아래 명령을 실행합니다:
   ```bash
   node unity-export/extract_data.mjs
   ```
