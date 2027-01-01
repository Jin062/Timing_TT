/* Table Survival (뱀파이어 서바이벌 × 탁구 컨셉 아트) — Standalone 2D Horde Survival Engine */
(function () {
  'use strict';

  const SAVE_KEY = 'tt3d-bsrv-v1';
  const TARGET_TIME = 300; // 5:00 final boss victory clear!
  const WORLD_TILE = 960;  // Seamless court marking cadence

  const BS_EN = {
    '강태오': 'Taeo Kang',
    '포핸드 드라이브': 'Forehand Loop',
    '강력한 탑스핀 드라이브 시작 · 모든 피해 +12%': 'Starts with heavy topspin loop · All DMG +12%',
    '윤서연': 'Seoyeon Yoon',
    '커스텀 러버 공학': 'Custom Rubber Tech',
    '회전 라켓 보호막 시작 · 자석 범위 +40% · EXP +15%': 'Starts with orbiting rackets · Magnet +40% · EXP +15%',
    '한지우': 'Jiwoo Han',
    '풋워크 백핸드': 'Footwork Backhand',
    '넓은 백핸드 참격 시작 · 이동속도 +18% · HP +20': 'Starts with wide backhand slash · Move Speed +18% · HP +20',
    '스매시 드라이브': 'Smash Drive',
    '하이퍼 캐논': 'Hyper Cannon',
    '가장 가까운 적에게 회전 공을 고속 발사합니다.': 'Fires high-speed spin balls at the nearest enemy.',
    '3연발 관통 화염 드라이브를 난사합니다!': 'Rapid-fires 3 piercing flame drives!',
    '오비탈 라켓': 'Orbital Rackets',
    '블레이드 스톰': 'Blade Storm',
    '주변을 도는 라켓이 접근한 적을 밀쳐 베어냅니다.': 'Orbiting rackets slice and knock back nearby bots.',
    '5개의 대형 황금 라켓이 초고속 회전합니다!': '5 giant golden rackets spin at hyper speed!',
    '백핸드 슬래시': 'Backhand Slash',
    '아크 사이클론': 'Arc Cyclone',
    '진행 방향으로 넓은 라켓 검기를 휘둘러 쓸어버립니다.': 'Sweeps a wide energy arc in your movement direction.',
    '양방향 초대형 치명타 충격파를 연속 방출합니다!': 'Unleashes massive dual-direction critical shockwaves!',
    '체크 네트': 'Check Net',
    '테슬라 배리어': 'Tesla Barrier',
    '주기적으로 전기 네트 링을 펼쳐 적을 밀어냅니다.': 'Periodically pulses an electric net ring to push bots back.',
    '고속 전기 충격파가 사방을 휩씁니다!': 'Rapid electric shockwaves sweep all directions!',
    '멀티볼 바운스': 'Multiball Bounce',
    '핀볼 노바': 'Pinball Nova',
    '적 사이를 튕겨 다니는 공을 발사합니다.': 'Launches balls that ricochet between enemies.',
    '거대한 황금 공이 폭발하며 고속 도탄됩니다!': 'Giant golden balls ricochet explosively at high speed!',
    '스핀 드론': 'Spin Drone',
    '타이탄 로봇': 'Titan Bot',
    '자동 볼서버 드론이 강한 적을 연사합니다.': 'Auto ball-server drone fires bursts at nearby bots.',
    '쌍둥이 드론이 고속 에너지 볼을 퍼붓습니다!': 'Twin drones rain high-speed energy balls!',
    '파워 그립': 'Power Grip',
    '모든 무기 피해량 +18%': 'All weapon DMG +18%',
    '터보 코어': 'Turbo Core',
    '모든 무기 쿨타임 -10%': 'All weapon cooldown -10%',
    '와이드 러버': 'Wide Rubber',
    '공격 범위·크기 +16%': 'Attack area & size +16%',
    '스피드 슈즈': 'Speed Shoes',
    '이동 속도 +11%': 'Move speed +11%',
    '자석 스트랩': 'Magnet Strap',
    '자석 범위 +42% · EXP +10%': 'Magnet range +42% · EXP +10%',
    '철벽 밴드': 'Iron Band',
    '최대 HP +25 · 피해 -10% · 즉시 회복': 'Max HP +25 · Damage taken -10% · Instant heal',
    '처치': 'Kills',
    '목표': 'Goal',
    '보스': 'Boss',
    '결전': 'FINAL',
    '일시정지': 'Pause',
    '나가기': 'Exit',
    '챔피언 메카': 'Champion Mecha',
    '서브 로봇 대장': 'Serve-Bot Captain',
    '마스터 오토마톤': 'Master Automaton',
    '이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc': 'Move WASD / Arrows · Auto-Attack · Pause Esc',
    '5분 생존 후 마스터 오토마톤을 제압하세요!': 'Survive 5 minutes and defeat the Master Automaton!',
    '박쥐 공 편대 급습!': 'Swarm Ball Ambush!',
    '서브 로봇 대장 제압! 황금 상자 드랍!': 'Captain defeated! Golden Chest dropped!',
    '⚠ 서브 로봇 대장 출현! (처치 시 황금 상자)': '⚠ Serve-Bot Captain appeared! (Drops Golden Chest)',
    '👑 최종 보스 마스터 오토마톤 강림!': '👑 Final Boss Master Automaton has arrived!',
    '자석 코어 발동! 전체 보석 흡수!': 'Magnet Core! Absorbing all gems!',
    '레벨 업!': 'LEVEL UP!',
    '카드 클릭 또는 1 · 2 · 3': 'Click a card or press 1 · 2 · 3',
    '★ 진화 가능': '★ EVOLUTION READY',
    '새 무기': 'NEW WEAPON',
    '무기': 'WEAPON',
    '진화 짝': 'Evo Pair',
    '새 특성': 'NEW PASSIVE',
    '특성': 'PASSIVE',
    '보급': 'SUPPLY',
    '이온 음료': 'Sports Drink',
    '보너스 메달': 'Bonus Medal',
    '체력을 40 회복합니다.': 'Restores 40 HP.',
    '보너스 +20 핑을 챙깁니다.': 'Grants +20 bonus Ping.',
    '진화 완료!': 'Evolved!',
    '황금 보물 상자!': 'Golden Treasure Chest!',
    '무기가 최종 진화했습니다! 보너스 +30 핑 획득': 'Weapon evolved to final form! +30 bonus Ping',
    '무기 즉시 강화 + 체력 +30 회복 + 25 핑': 'Instant weapon upgrade + 30 HP + 25 Ping',
    '보물 보급품!': 'Treasure Supply!',
    '체력 전부 회복 + 보너스 +40 핑': 'Full HP restored + 40 bonus Ping',
    '계속 싸우기': 'Keep Fighting',
    '탁구 아레나 · 뱀파이어 서바이벌 모드': 'TABLE ARENA · HORDE SURVIVAL MODE',
    '테이블 서바이벌': 'Table Survival',
    '몰려드는 탁구 로봇을 자동 무기로 쓸어버리고 보석을 모아 무기를 진화시키세요. 5분 뒤 출현하는 최종 보스를 처치하면 클리어합니다.': 'Sweep waves of ping-pong bots with auto-weapons, collect gems to evolve gear, and defeat the 5-minute final boss.',
    '최고': 'Best',
    '최다': 'Most',
    '클리어': 'Clears',
    '시작 무기': 'Start Weapon',
    'WASD / 방향키 · 모바일 터치 조이스틱 · 레벨업 1/2/3': 'WASD / Arrows · Mobile Touch Stick · Level Up 1/2/3',
    '닫기': 'Close',
    '출격하기': 'Deploy',
    '계속하기': 'Resume',
    '다시 시작': 'Restart',
    '아레나 클리어!': 'Arena Cleared!',
    '쓰러졌습니다': 'Defeated',
    '생존 시간': 'Survival Time',
    '달성 레벨': 'Level Reached',
    '처치 수': 'Bots Defeated',
    '누적 피해': 'Total Damage',
    '핑 획득': 'Ping Earned',
    '다시 출격': 'Play Again',
    '캐릭터 선택': 'Select Character',
    '첫 도전': 'First Run',
    '진행 시간': 'Time',
    '핑': 'Ping'
  };

  const BS_JA = {
    '강태오': 'カン・テオ',
    '포핸드 드라이브': 'フォアハンドドライブ',
    '강력한 탑스핀 드라이브 시작 · 모든 피해 +12%': '強力なドライブで開始 · 全ダメージ +12%',
    '윤서연': 'ユン・ソヨン',
    '커스텀 러버 공학': 'カスタムラバー工学',
    '회전 라켓 보호막 시작 · 자석 범위 +40% · EXP +15%': '回転ラケットで開始 · 磁石範囲 +40% · EXP +15%',
    '한지우': 'ハン・ジウ',
    '풋워크 백핸드': 'フットワークバック',
    '넓은 백핸드 참격 시작 · 이동속도 +18% · HP +20': '広範囲バック斬撃で開始 · 移動速度 +18% · HP +20',
    '스매시 드라이브': 'スマッシュドライブ',
    '하이퍼 캐논': 'ハイパーキャノン',
    '가장 가까운 적에게 회전 공을 고속 발사합니다.': '一番近い敵に高速回転ボールを発射します。',
    '3연발 관통 화염 드라이브를 난사합니다!': '3連貫通炎ドライブを連射します！',
    '오비탈 라켓': 'オービタルラケット',
    '블레이드 스톰': 'ブレードストーム',
    '주변을 도는 라켓이 접근한 적을 밀쳐 베어냅니다.': '周囲を回るラケットが近づく敵を弾き斬ります。',
    '5개의 대형 황금 라켓이 초고속 회전합니다!': '5本の大型黄金ラケットが超高速回転！',
    '백핸드 슬래시': 'バックハンドスラッシュ',
    '아크 사이클론': 'アークサイクロン',
    '진행 방향으로 넓은 라켓 검기를 휘둘러 쓸어버립니다.': '進行方向へ広い斬撃を放ち一掃します。',
    '양방향 초대형 치명타 충격파를 연속 방출합니다!': '両方向に超大型クリティカル衝撃波を連続放出！',
    '체크 네트': 'チェックネット',
    '테슬라 배리어': 'テスラバリア',
    '주기적으로 전기 네트 링을 펼쳐 적을 밀어냅니다.': '定期的に電気ネットを展開して敵を押し戻します。',
    '고속 전기 충격파가 사방을 휩씁니다!': '高速電気衝撃波が四方を薙ぎ払います！',
    '멀티볼 바운스': 'マルチボールバウンス',
    '핀볼 노바': 'ピンボールノヴァ',
    '적 사이를 튕겨 다니는 공을 발사합니다.': '敵の間を跳ね回るボールを発射します。',
    '거대한 황금 공이 폭발하며 고속 도탄됩니다!': '巨大な黄金ボールが爆発しながら高速反射！',
    '스핀 드론': 'スピンドローン',
    '타이탄 로봇': 'タイタンボット',
    '자동 볼서버 드론이 강한 적을 연사합니다.': '自動ボールマシンドローンが強い敵を連射します。',
    '쌍둥이 드론이 고속 에너지 볼을 퍼붓습니다!': '双子ドローンが高速エネルギー弾を浴びせます！',
    '파워 그립': 'パワーグリップ',
    '모든 무기 피해량 +18%': '全武器ダメージ +18%',
    '터보 코어': 'ターボコア',
    '모든 무기 쿨타임 -10%': '全武器クールタイム -10%',
    '와이드 러버': 'ワイドラバー',
    '공격 범위·크기 +16%': '攻撃範囲・サイズ +16%',
    '스피드 슈즈': 'スピードシューズ',
    '이동 속도 +11%': '移動速度 +11%',
    '자석 스트랩': 'マグネットストラップ',
    '자석 범위 +42% · EXP +10%': '磁石範囲 +42% · EXP +10%',
    '철벽 밴드': '鉄壁バンド',
    '최대 HP +25 · 피해 -10% · 즉시 회복': '最大HP +25 · 被ダメージ -10% · 即時回復',
    '처치': '撃破',
    '목표': '目標',
    '보스': 'ボス',
    '결전': '決戦',
    '일시정지': '一時停止',
    '나가기': '終了',
    '챔피언 메카': 'チャンピオンメカ',
    '서브 로봇 대장': 'サーブロボ隊長',
    '마스터 오토마톤': 'マスターオートマトン',
    '이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc': '移動 WASD / 矢印キー · 自動攻撃 · 一時停止 Esc',
    '5분 생존 후 마스터 오토마톤을 제압하세요!': '5分生存してマスターオートマトンを撃破しよう！',
    '박쥐 공 편대 급습!': 'スウォームボール急襲！',
    '서브 로봇 대장 제압! 황금 상자 드랍!': '隊長撃破！黄金の宝箱ドロップ！',
    '⚠ 서브 로봇 대장 출현! (처치 시 황금 상자)': '⚠ サーブロボ隊長出現！（撃破で黄金箱）',
    '👑 최종 보스 마스터 오토마톤 강림!': '👑 最終ボス マスターオートマトン降臨！',
    '자석 코어 발동! 전체 보석 흡수!': 'マグネットコア発動！全ジェム回収！',
    '레벨 업!': 'レベルアップ！',
    '카드 클릭 또는 1 · 2 · 3': 'カードをクリック または 1 · 2 · 3',
    '★ 진화 가능': '★ 進化可能',
    '새 무기': '新武器',
    '무기': '武器',
    '진화 짝': '進化ペア',
    '새 특성': '新パッシブ',
    '특성': 'パッシブ',
    '보급': '補給',
    '이온 음료': 'スポーツドリンク',
    '보너스 메달': 'ボーナスメダル',
    '체력을 40 회복합니다.': 'HPを40回復します。',
    '보너스 +20 핑을 챙깁니다.': 'ボーナス +20 ピングを獲得。',
    '진화 완료!': '進化完了！',
    '황금 보물 상자!': '黄金の宝箱！',
    '무기가 최종 진화했습니다! 보너스 +30 핑 획득': '武器が最終進化！ボーナス +30 ピング',
    '무기 즉시 강화 + 체력 +30 회복 + 25 핑': '武器即時強化 + HP30回復 + 25ピング',
    '보물 보급품!': 'トレジャー補給！',
    '체력 전부 회복 + 보너스 +40 핑': 'HP全回復 + ボーナス +40 ピング',
    '계속 싸우기': '戦闘続行',
    '탁구 아레나 · 뱀파이어 서바이벌 모드': '卓球アリーナ · サバイバルモード',
    '테이블 서바이벌': 'テーブルサバイバル',
    '몰려드는 탁구 로봇을 자동 무기로 쓸어버리고 보석을 모아 무기를 진화시키세요. 5분 뒤 출현하는 최종 보스를 처치하면 클리어합니다.': '押し寄せる卓球ロボットを自動武器で一掃し、ジェムで武器を進化させよう。5分後の最終ボスを倒すとクリア！',
    '최고': 'ベスト',
    '최다': '最多',
    '클리어': 'クリア',
    '시작 무기': '初期武器',
    'WASD / 방향키 · 모바일 터치 조이스틱 · 레벨업 1/2/3': 'WASD / 矢印 · タッチスティック · レベルアップ 1/2/3',
    '닫기': '閉じる',
    '출격하기': '出撃する',
    '계속하기': '続ける',
    '다시 시작': 'やり直す',
    '아레나 클리어!': 'アリーナクリア！',
    '쓰러졌습니다': '敗北しました',
    '생존 시간': '生存時間',
    '달성 레벨': '到達レベル',
    '처치 수': '撃破数',
    '누적 피해': '総ダメージ',
    '핑 획득': 'ピング獲得',
    '다시 출격': 'もう一度出撃',
    '캐릭터 선택': 'キャラ選択',
    '첫 도전': '初挑戦',
    '진행 시간': '経過時間',
    '핑': 'ピング'
  };

  const BS_ZH = {
    '강태오': '姜太浩',
    '포핸드 드라이브': '正手弧圈',
    '강력한 탑스핀 드라이브 시작 · 모든 피해 +12%': '强力上旋开局 · 全伤害 +12%',
    '윤서연': '尹书妍',
    '커스텀 러버 공학': '定制胶皮工学',
    '회전 라켓 보호막 시작 · 자석 범위 +40% · EXP +15%': '环绕球拍开局 · 磁吸范围 +40% · EXP +15%',
    '한지우': '韩智宇',
    '풋워크 백핸드': '步法反手',
    '넓은 백핸드 참격 시작 · 이동속도 +18% · HP +20': '大范围反手斩开局 · 移速 +18% · HP +20',
    '스매시 드라이브': '扣杀弧圈',
    '하이퍼 캐논': '超级加农',
    '가장 가까운 적에게 회전 공을 고속 발사합니다.': '向最近敌人高速发射旋转球。',
    '3연발 관통 화염 드라이브를 난사합니다!': '连续发射3发穿透火焰弧圈！',
    '오비탈 라켓': '环绕球拍',
    '블레이드 스톰': '利刃风暴',
    '주변을 도는 라켓이 접근한 적을 밀쳐 베어냅니다.': '环绕球拍击退并斩击靠近的敌人。',
    '5개의 대형 황금 라켓이 초고속 회전합니다!': '5把巨型黄金球拍超高速旋转！',
    '백핸드 슬래시': '反手斩击',
    '아크 사이클론': '弧光旋风',
    '진행 방향으로 넓은 라켓 검기를 휘둘러 쓸어버립니다.': '朝移动方向挥出宽幅剑气横扫敌人。',
    '양방향 초대형 치명타 충격파를 연속 방출합니다!': '连续向双方向释放超大暴击冲击波！',
    '체크 네트': '电网屏障',
    '테슬라 배리어': '特斯拉护盾',
    '주기적으로 전기 네트 링을 펼쳐 적을 밀어냅니다.': '定期展开电网圆环击退敌人。',
    '고속 전기 충격파가 사방을 휩씁니다!': '高速电击波横扫四周！',
    '멀티볼 바운스': '多球弹射',
    '핀볼 노바': '弹珠新星',
    '적 사이를 튕겨 다니는 공을 발사합니다.': '发射在敌人间弹跳的球。',
    '거대한 황금 공이 폭발하며 고속 도탄됩니다!': '巨型黄金球爆炸并高速弹射！',
    '스핀 드론': '旋转无人机',
    '타이탄 로봇': '泰坦机器人',
    '자동 볼서버 드론이 강한 적을 연사합니다.': '自动发球无人机连射强敌。',
    '쌍둥이 드론이 고속 에너지 볼을 퍼붓습니다!': '双子无人机倾泻高速能量球！',
    '파워 그립': '力量握把',
    '모든 무기 피해량 +18%': '全武器伤害 +18%',
    '터보 코어': '涡轮核心',
    '모든 무기 쿨타임 -10%': '全武器冷却 -10%',
    '와이드 러버': '加宽胶皮',
    '공격 범위·크기 +16%': '攻击范围与大小 +16%',
    '스피드 슈즈': '极速球鞋',
    '이동 속도 +11%': '移动速度 +11%',
    '자석 스트랩': '磁力腕带',
    '자석 범위 +42% · EXP +10%': '磁吸范围 +42% · EXP +10%',
    '철벽 밴드': '铁壁护腕',
    '최대 HP +25 · 피해 -10% · 즉시 회복': '最大HP +25 · 受伤 -10% · 立即回复',
    '처치': '击杀',
    '목표': '目标',
    '보스': '首领',
    '결전': '决战',
    '일시정지': '暂停',
    '나가기': '退出',
    '챔피언 메카': '冠军机甲',
    '서브 로봇 대장': '发球机队长',
    '마스터 오토마톤': '大师自动机',
    '이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc': '移动 WASD / 方向键 · 自动攻击 · 暂停 Esc',
    '5분 생존 후 마스터 오토마톤을 제압하세요!': '生存5分钟并击败大师自动机！',
    '박쥐 공 편대 급습!': '蜂群球突袭！',
    '서브 로봇 대장 제압! 황금 상자 드랍!': '击败队长！掉落黄金宝箱！',
    '⚠ 서브 로봇 대장 출현! (처치 시 황금 상자)': '⚠ 发球机队长出现！（击败掉黄金箱）',
    '👑 최종 보스 마스터 오토마톤 강림!': '👑 最终首领大师自动机降临！',
    '자석 코어 발동! 전체 보석 흡수!': '磁力核心激活！吸收全部宝石！',
    '레벨 업!': '升级！',
    '카드 클릭 또는 1 · 2 · 3': '点击卡片或按 1 · 2 · 3',
    '★ 진화 가능': '★ 可进化',
    '새 무기': '新武器',
    '무기': '武器',
    '진화 짝': '进化搭档',
    '새 특성': '新被动',
    '특성': '被动',
    '보급': '补给',
    '이온 음료': '运动饮料',
    '보너스 메달': '奖励奖牌',
    '체력을 40 회복합니다.': '恢复40点生命值。',
    '보너스 +20 핑을 챙깁니다.': '获得 +20 奖励乒币。',
    '진화 완료!': '进化完成！',
    '황금 보물 상자!': '黄金宝箱！',
    '무기가 최종 진화했습니다! 보너스 +30 핑 획득': '武器最终进化！奖励 +30 乒币',
    '무기 즉시 강화 + 체력 +30 회복 + 25 핑': '武器立即强化 + 回复30HP + 25乒币',
    '보물 보급품!': '宝藏补给！',
    '체력 전부 회복 + 보너스 +40 핑': '生命全满 + 奖励 +40 乒币',
    '계속 싸우기': '继续战斗',
    '탁구 아레나 · 뱀파이어 서바이벌 모드': '乒乓竞技场 · 生存割草模式',
    '테이블 서바이벌': '球台大逃杀',
    '몰려드는 탁구 로봇을 자동 무기로 쓸어버리고 보석을 모아 무기를 진화시키세요. 5분 뒤 출현하는 최종 보스를 처치하면 클리어합니다.': '用自动武器横扫乒乓机器人潮，收集宝石进化装备，击败5分钟后出现的最终首领即可通关。',
    '최고': '最佳',
    '최다': '最多',
    '클리어': '通关',
    '시작 무기': '初始武器',
    'WASD / 방향키 · 모바일 터치 조이스틱 · 레벨업 1/2/3': 'WASD / 方向键 · 触屏摇杆 · 升级 1/2/3',
    '닫기': '关闭',
    '출격하기': '出发',
    '계속하기': '继续',
    '다시 시작': '重新开始',
    '아레나 클리어!': '竞技场通关！',
    '쓰러졌습니다': '挑战失败',
    '생존 시간': '生存时间',
    '달성 레벨': '达到等级',
    '처치 수': '击杀数',
    '누적 피해': '总伤害',
    '핑 획득': '获得乒币',
    '다시 출격': '再次出发',
    '캐릭터 선택': '选择角色',
    '첫 도전': '首次挑战',
    '진행 시간': '用时',
    '핑': '乒币'
  };

  const BS_ZHT = {
    '강태오': '姜太浩',
    '포핸드 드라이브': '正手弧圈',
    '강력한 탑스핀 드라이브 시작 · 모든 피해 +12%': '強力上旋開局 · 全傷害 +12%',
    '윤서연': '尹書妍',
    '커스텀 러버 공학': '客製膠皮工學',
    '회전 라켓 보호막 시작 · 자석 범위 +40% · EXP +15%': '環繞球拍開局 · 磁吸範圍 +40% · EXP +15%',
    '한지우': '韓智宇',
    '풋워크 백핸드': '步法反手',
    '넓은 백핸드 참격 시작 · 이동속도 +18% · HP +20': '大範圍反手斬開局 · 移速 +18% · HP +20',
    '스매시 드라이브': '扣殺弧圈',
    '하이퍼 캐논': '超級加農',
    '가장 가까운 적에게 회전 공을 고속 발사합니다.': '向最近敵人高速發射旋轉球。',
    '3연발 관통 화염 드라이브를 난사합니다!': '連續發射3發穿透火焰弧圈！',
    '오비탈 라켓': '環繞球拍',
    '블레이드 스톰': '利刃風暴',
    '주변을 도는 라켓이 접근한 적을 밀쳐 베어냅니다.': '環繞球拍擊退並斬擊靠近的敵人。',
    '5개의 대형 황금 라켓이 초고속 회전합니다!': '5把巨型黃金球拍超高速旋轉！',
    '백핸드 슬래시': '反手斬擊',
    '아크 사이클론': '弧光旋風',
    '진행 방향으로 넓은 라켓 검기를 휘둘러 쓸어버립니다.': '朝移動方向揮出寬幅劍氣橫掃敵人。',
    '양방향 초대형 치명타 충격파를 연속 방출합니다!': '連續向雙方向釋放超大爆擊衝擊波！',
    '체크 네트': '電網屏障',
    '테슬라 배리어': '特斯拉護盾',
    '주기적으로 전기 네트 링을 펼쳐 적을 밀어냅니다.': '定期展開電網圓環擊退敵人。',
    '고속 전기 충격파가 사방을 휩씁니다!': '高速電擊波橫掃四周！',
    '멀티볼 바운스': '多球彈射',
    '핀볼 노바': '彈珠新星',
    '적 사이를 튕겨 다니는 공을 발사합니다.': '發射在敵人間彈跳的球。',
    '거대한 황금 공이 폭발하며 고속 도탄됩니다!': '巨型黃金球爆炸並高速彈射！',
    '스핀 드론': '旋轉無人機',
    '타이탄 로봇': '泰坦機器人',
    '자동 볼서버 드론이 강한 적을 연사합니다.': '自動發球無人機連射強敵。',
    '쌍둥이 드론이 고속 에너지 볼을 퍼붓습니다!': '雙子無人機傾瀉高速能量球！',
    '파워 그립': '力量握把',
    '모든 무기 피해량 +18%': '全武器傷害 +18%',
    '터보 코어': '渦輪核心',
    '모든 무기 쿨타임 -10%': '全武器冷卻 -10%',
    '와이드 러버': '加寬膠皮',
    '공격 범위·크기 +16%': '攻擊範圍與大小 +16%',
    '스피드 슈즈': '極速球鞋',
    '이동 속도 +11%': '移動速度 +11%',
    '자석 스트랩': '磁力腕帶',
    '자석 범위 +42% · EXP +10%': '磁吸範圍 +42% · EXP +10%',
    '철벽 밴드': '鐵壁護腕',
    '최대 HP +25 · 피해 -10% · 즉시 회복': '最大HP +25 · 受傷 -10% · 立即回復',
    '처치': '擊殺',
    '목표': '目標',
    '보스': '首領',
    '결전': '決戰',
    '일시정지': '暫停',
    '나가기': '離開',
    '챔피언 메카': '冠軍機甲',
    '서브 로봇 대장': '發球機隊長',
    '마스터 오토마톤': '大師自動機',
    '이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc': '移動 WASD / 方向鍵 · 自動攻擊 · 暫停 Esc',
    '5분 생존 후 마스터 오토마톤을 제압하세요!': '生存5分鐘並擊敗大師自動機！',
    '박쥐 공 편대 급습!': '蜂群球突襲！',
    '서브 로봇 대장 제압! 황금 상자 드랍!': '擊敗隊長！掉落黃金寶箱！',
    '⚠ 서브 로봇 대장 출현! (처치 시 황금 상자)': '⚠ 發球機隊長出現！（擊敗掉黃金箱）',
    '👑 최종 보스 마스터 오토마톤 강림!': '👑 最終首領大師自動機降臨！',
    '자석 코어 발동! 전체 보석 흡수!': '磁力核心啟動！吸收全部寶石！',
    '레벨 업!': '升級！',
    '카드 클릭 또는 1 · 2 · 3': '點擊卡片或按 1 · 2 · 3',
    '★ 진화 가능': '★ 可進化',
    '새 무기': '新武器',
    '무기': '武器',
    '진화 짝': '進化搭檔',
    '새 특성': '新被動',
    '특성': '被動',
    '보급': '補給',
    '이온 음료': '運動飲料',
    '보너스 메달': '獎勵獎牌',
    '체력을 40 회복합니다.': '恢復40點生命值。',
    '보너스 +20 핑을 챙깁니다.': '獲得 +20 獎勵乒幣。',
    '진화 완료!': '進化完成！',
    '황금 보물 상자!': '黃金寶箱！',
    '무기가 최종 진화했습니다! 보너스 +30 핑 획득': '武器最終進化！獎勵 +30 乒幣',
    '무기 즉시 강화 + 체력 +30 회복 + 25 핑': '武器立即強化 + 回復30HP + 25乒幣',
    '보물 보급품!': '寶藏補給！',
    '체력 전부 회복 + 보너스 +40 핑': '生命全滿 + 獎勵 +40 乒幣',
    '계속 싸우기': '繼續戰鬥',
    '탁구 아레나 · 뱀파이어 서바이벌 모드': '乒乓競技場 · 生存割草模式',
    '테이블 서바이벌': '球台大逃殺',
    '몰려드는 탁구 로봇을 자동 무기로 쓸어버리고 보석을 모아 무기를 진화시키세요. 5분 뒤 출현하는 최종 보스를 처치하면 클리어합니다.': '用自動武器橫掃乒乓機器人潮，收集寶石進化裝備，擊敗5分鐘後出現的最終首領即可通關。',
    '최고': '最佳',
    '최다': '最多',
    '클리어': '通關',
    '시작 무기': '初始武器',
    'WASD / 방향키 · 모바일 터치 조이스틱 · 레벨업 1/2/3': 'WASD / 方向鍵 · 觸控搖桿 · 升級 1/2/3',
    '닫기': '關閉',
    '출격하기': '出發',
    '계속하기': '繼續',
    '다시 시작': '重新開始',
    '아레나 클리어!': '競技場通關！',
    '쓰러졌습니다': '挑戰失敗',
    '생존 시간': '生存時間',
    '달성 레벨': '達到等級',
    '처치 수': '擊殺數',
    '누적 피해': '總傷害',
    '핑 획득': '獲得乒幣',
    '다시 출격': '再次出發',
    '캐릭터 선택': '選擇角色',
    '첫 도전': '首次挑戰',
    '진행 시간': '用時',
    '핑': '乒幣'
  };

  function bsLang() {
    try {
      if (typeof LANG !== 'undefined' && LANG) return LANG;
      return localStorage.getItem('tt3d-lang') || 'ko';
    } catch (e) { return 'ko'; }
  }
  function T(ko) {
    const l = bsLang();
    if (l === 'ko') return ko;
    if (l === 'ja' && BS_JA[ko]) return BS_JA[ko];
    if (l === 'zh' && BS_ZH[ko]) return BS_ZH[ko];
    if (l === 'zht' && BS_ZHT[ko]) return BS_ZHT[ko];
    if (BS_EN[ko]) return BS_EN[ko];
    if (typeof window.trS === 'function') {
      const tr = window.trS(ko);
      if (tr && tr !== ko) return tr;
    }
    return ko;
  }
  function fmtKills(n) {
    const l = bsLang();
    return l === 'ko' ? `${n}처치` : l === 'ja' ? `${n}撃破` : l === 'zh' ? `${n}击杀` : l === 'zht' ? `${n}擊殺` : `${n} kills`;
  }
  function fmtWins(n) {
    const l = bsLang();
    return l === 'ko' ? `${n}회` : l === 'ja' ? `${n}回` : (l === 'zh' || l === 'zht') ? `${n}次` : `${n}`;
  }
  function fmtUnits(n) {
    const l = bsLang();
    return l === 'ko' ? `${n}기` : l === 'ja' ? `${n}体` : (l === 'zh' || l === 'zht') ? `${n}台` : `${n}`;
  }

  // ---- Playable Characters (crisp transparent 16-bit RPG pixel-art sprites) ----
  const CHARS = [
    {
      id: 'striker',
      name: '강태오',
      role: '포핸드 드라이브',
      img: 'bs/px_striker.png',
      accent: '#ef4444',
      cardBg: '#231920',
      startW: 'drive',
      desc: '강력한 탑스핀 드라이브 시작 · 모든 피해 +12%',
      stats: { hp: 105, spd: 215, dmg: 1.12, cd: 1.0, area: 1.0, mag: 95, exp: 1.0, arm: 0 }
    },
    {
      id: 'crafter',
      name: '윤서연',
      role: '커스텀 러버 공학',
      img: 'bs/px_crafter.png',
      accent: '#38bdf8',
      cardBg: '#162130',
      startW: 'orbit',
      desc: '회전 라켓 보호막 시작 · 자석 범위 +40% · EXP +15%',
      stats: { hp: 100, spd: 210, dmg: 1.0, cd: 0.96, area: 1.06, mag: 135, exp: 1.15, arm: 0 }
    },
    {
      id: 'runner',
      name: '한지우',
      role: '풋워크 백핸드',
      img: 'bs/px_runner.png',
      accent: '#10b981',
      cardBg: '#142421',
      startW: 'slash',
      desc: '넓은 백핸드 참격 시작 · 이동속도 +18% · HP +20',
      stats: { hp: 125, spd: 250, dmg: 1.0, cd: 0.94, area: 1.0, mag: 100, exp: 1.0, arm: 0.05 }
    }
  ];

  // ---- Bespoke SVG Emblems for Passives & Supply Cards (matching generated weapon art) ----
  const PASSIVE_SVG = {
    grip: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><circle cx="32" cy="32" r="24" fill="#f59e0b" fill-opacity=".14"/><path d="M22 46L34 18L44 22L32 50Z" fill="#d97706" stroke="#fef3c7" stroke-width="2" stroke-linejoin="round"/><path d="M25 39L37 44M27 33L39 38M30 27L42 32" stroke="#78350f" stroke-width="2.6" stroke-linecap="round"/><path d="M18 24l6-2-2 6m26 12l4-4 1 6" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
    core: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><circle cx="32" cy="32" r="22" fill="#0ea5e9" fill-opacity=".15" stroke="#38bdf8" stroke-width="2.5"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"/><path d="M34 18L22 35h10l-2 11 12-17H32l2-11z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    wide: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><rect x="16" y="14" width="32" height="36" rx="8" fill="#dc2626" stroke="#fecaca" stroke-width="2"/><g fill="#7f1d1d"><circle cx="24" cy="22" r="2"/><circle cx="32" cy="22" r="2"/><circle cx="40" cy="22" r="2"/><circle cx="24" cy="30" r="2"/><circle cx="32" cy="30" r="2"/><circle cx="40" cy="30" r="2"/><circle cx="24" cy="38" r="2"/><circle cx="32" cy="38" r="2"/><circle cx="40" cy="38" r="2"/></g><path d="M8 32h6m-4-4l-4 4 4 4M56 32h-6m4-4l4 4-4 4" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
    boots: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><path d="M12 42h40v6H12z" fill="#f8fafc" stroke="#0f172a" stroke-width="1.5"/><path d="M14 42l4-18 11 4 8-8 13 12c3 3 3 10-1 10H14z" fill="#10b981" stroke="#d1fae5" stroke-width="2" stroke-linejoin="round"/><path d="M8 22h11M6 30h9" stroke="#34d399" stroke-width="2.5" stroke-linecap="round"/><path d="M26 30l10 6" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    magnet: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><path d="M18 16v18a14 14 0 0 0 28 0V16" fill="none" stroke="#ef4444" stroke-width="9" stroke-linecap="butt"/><path d="M18 16v9" stroke="#e2e8f0" stroke-width="9"/><path d="M46 16v9" stroke="#38bdf8" stroke-width="9"/><circle cx="32" cy="18" r="6" fill="#f8fafc" stroke="#f59e0b" stroke-width="2"/><path d="M25 27c3 2 11 2 14 0" fill="none" stroke="#fde047" stroke-width="1.8" stroke-dasharray="2 2"/></svg>`,
    armor: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><path d="M32 10l20 8v16c0 12-9 19-20 22-11-3-20-10-20-22V18l20-8z" fill="#1d4ed8" stroke="#bfdbfe" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 18l12 5v10c0 7-5 12-12 14-7-2-12-7-12-14V23l12-5z" fill="#3b82f6" fill-opacity=".6"/><path d="M32 25v14M25 32h14" stroke="#fef08a" stroke-width="3.6" stroke-linecap="round"/></svg>`,
    heal: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><rect x="26" y="10" width="12" height="7" rx="2" fill="#f8fafc"/><path d="M22 20h20l4 8v22a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V28l4-8z" fill="#10b981" stroke="#d1fae5" stroke-width="2"/><path d="M20 34h24v8H20z" fill="#ecfdf5" fill-opacity=".85"/><path d="M32 35v6M29 38h6" stroke="#059669" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    ping: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="#101b2d"/><circle cx="32" cy="34" r="20" fill="#f59e0b" stroke="#fef08a" stroke-width="2.5"/><circle cx="32" cy="34" r="14" fill="none" stroke="#b45309" stroke-width="2"/><path d="M26 10h12l-3 7h-6l-3-7z" fill="#ef4444"/><path d="M32 25l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L32 39.5l-5.7 3.1 1.1-6.4-4.6-4.5 6.4-.9z" fill="#fef3c7"/></svg>`
  };

  // ---- 6 Active Weapons (Lv 1–5 + Evolution!) ----
  const WEAPONS = {
    drive:  { id: 'drive',  name: '스매시 드라이브', evoName: '하이퍼 캐논',   img: 'bs/w_drive.jpg',  pair: 'grip',   desc: '가장 가까운 적에게 회전 공을 고속 발사합니다.',       evoDesc: '3연발 관통 화염 드라이브를 난사합니다!' },
    orbit:  { id: 'orbit',  name: '오비탈 라켓',    evoName: '블레이드 스톰', img: 'bs/w_orbit.jpg',  pair: 'core',   desc: '주변을 도는 라켓이 접근한 적을 밀쳐 베어냅니다.',   evoDesc: '5개의 대형 황금 라켓이 초고속 회전합니다!' },
    slash:  { id: 'slash',  name: '백핸드 슬래시',  evoName: '아크 사이클론', img: 'bs/w_slash.jpg',  pair: 'wide',   desc: '진행 방향으로 넓은 라켓 검기를 휘둘러 쓸어버립니다.', evoDesc: '양방향 초대형 치명타 충격파를 연속 방출합니다!' },
    net:    { id: 'net',    name: '체크 네트',      evoName: '테슬라 배리어', img: 'bs/w_net.jpg',    pair: 'armor',  desc: '주기적으로 전기 네트 링을 펼쳐 적을 밀어냅니다.',   evoDesc: '고속 전기 충격파가 사방을 휩씁니다!' },
    bounce: { id: 'bounce', name: '멀티볼 바운스',  evoName: '핀볼 노바',     img: 'bs/w_bounce.jpg', pair: 'boots',  desc: '적 사이를 튕겨 다니는 공을 발사합니다.',           evoDesc: '거대한 황금 공이 폭발하며 고속 도탄됩니다!' },
    drone:  { id: 'drone',  name: '스핀 드론',      evoName: '타이탄 로봇',   img: 'bs/w_drone.jpg',  pair: 'magnet', desc: '자동 볼서버 드론이 강한 적을 연사합니다.',           evoDesc: '쌍둥이 드론이 고속 에너지 볼을 퍼붓습니다!' }
  };

  // ---- 6 Passive Upgrades (Lv 1–5) ----
  const PASSIVES = {
    grip:   { id: 'grip',   name: '파워 그립',   svg: PASSIVE_SVG.grip,   desc: '모든 무기 피해량 +18%' },
    core:   { id: 'core',   name: '터보 코어',   svg: PASSIVE_SVG.core,   desc: '모든 무기 쿨타임 -10%' },
    wide:   { id: 'wide',   name: '와이드 러버', svg: PASSIVE_SVG.wide,   desc: '공격 범위·크기 +16%' },
    boots:  { id: 'boots',  name: '스피드 슈즈', svg: PASSIVE_SVG.boots,  desc: '이동 속도 +11%' },
    magnet: { id: 'magnet', name: '자석 스트랩', svg: PASSIVE_SVG.magnet, desc: '자석 범위 +42% · EXP +10%' },
    armor:  { id: 'armor',  name: '철벽 밴드',   svg: PASSIVE_SVG.armor,  desc: '최대 HP +25 · 피해 -10% · 즉시 회복' }
  };

  const WEAPON_KEYS = Object.keys(WEAPONS);
  const PASSIVE_KEYS = Object.keys(PASSIVES);

  // ---- Web Audio Foley (synthesized, respects SET.sound) ----
  let _ac = null;
  let _lastHitSfx = 0, _lastGemSfx = 0, _gemCombo = 0;
  function acGet() {
    try {
      if (typeof SET !== 'undefined' && !SET.sound) return null;
      if (typeof ac !== 'undefined' && ac) return ac;
      if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
      if (_ac.state === 'suspended') _ac.resume().catch(() => {});
      return _ac;
    } catch (e) { return null; }
  }
  function sfx(type) {
    const a = acGet(); if (!a) return;
    const now = performance.now();
    const t0 = a.currentTime + 0.004;
    const tone = (f0, f1, dur, vol, wave = 'triangle', delay = 0) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(Math.max(40, f0), t0 + delay);
      if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + delay + dur);
      g.gain.setValueAtTime(0.0001, t0 + delay);
      g.gain.linearRampToValueAtTime(vol, t0 + delay + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + dur);
      o.connect(g).connect(a.destination);
      o.start(t0 + delay); o.stop(t0 + delay + dur + 0.02);
    };
    if (type === 'shoot') {
      tone(580, 290, 0.06, 0.045, 'triangle');
    } else if (type === 'slash') {
      tone(340, 110, 0.11, 0.08, 'sawtooth');
    } else if (type === 'pulse') {
      tone(220, 72, 0.18, 0.09, 'sine');
    } else if (type === 'hit') {
      if (now - _lastHitSfx < 48) return;
      _lastHitSfx = now;
      tone(240, 95, 0.055, 0.055, 'square');
    } else if (type === 'kill') {
      if (now - _lastHitSfx < 36) return;
      _lastHitSfx = now;
      tone(420, 140, 0.09, 0.075, 'triangle');
    } else if (type === 'gem') {
      if (now - _lastGemSfx > 380) _gemCombo = 0;
      else _gemCombo = Math.min(10, _gemCombo + 1);
      if (now - _lastGemSfx < 45) return;
      _lastGemSfx = now;
      const f = 560 + _gemCombo * 48;
      tone(f, f * 1.25, 0.065, 0.06, 'sine');
    } else if (type === 'hurt') {
      tone(170, 56, 0.18, 0.17, 'sawtooth');
    } else if (type === 'heal') {
      tone(440, 660, 0.11, 0.09, 'sine');
      tone(660, 990, 0.14, 0.08, 'sine', 0.06);
    } else if (type === 'magnet') {
      tone(400, 1200, 0.24, 0.12, 'triangle');
    } else if (type === 'lvl') {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.2, 0.09, 'triangle', i * 0.055));
    } else if (type === 'evo') {
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.28, 0.11, 'triangle', i * 0.06));
    } else if (type === 'boss') {
      tone(140, 65, 0.42, 0.2, 'sawtooth');
      tone(185, 82, 0.4, 0.12, 'square', 0.15);
    } else if (type === 'win') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f, 0.34, 0.13, 'triangle', i * 0.09));
    } else if (type === 'lose') {
      [392, 330, 261, 196].forEach((f, i) => tone(f, f * 0.88, 0.28, 0.11, 'sawtooth', i * 0.11));
    }
  }

  // ---- Persistent Record ----
  const REC = { bestTime: 0, bestKills: 0, wins: 0, kills: 0, games: 0, day: '', got: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (saved && typeof saved === 'object') Object.assign(REC, saved);
  } catch (e) {}
  function recSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(REC)); } catch (e) {} }
  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  // ---- Asset Preload (seamless mirrored floor canvas + character portraits) ----
  const ASSETS = { floorCanvas: null, portraits: {} };
  let assetsLoaded = false;
  function loadAssets() {
    if (assetsLoaded) return;
    assetsLoaded = true;
    const fImg = new Image();
    fImg.onload = () => {
      // Build a 2x2 mirrored tile so Taraflex rubber floor repeats seamlessly forever
      const ts = 384;
      const c = document.createElement('canvas');
      c.width = ts * 2; c.height = ts * 2;
      const x = c.getContext('2d');
      x.drawImage(fImg, 0, 0, ts, ts);
      x.save(); x.translate(ts * 2, 0); x.scale(-1, 1); x.drawImage(fImg, 0, 0, ts, ts); x.restore();
      x.save(); x.translate(0, ts * 2); x.scale(1, -1); x.drawImage(fImg, 0, 0, ts, ts); x.restore();
      x.save(); x.translate(ts * 2, ts * 2); x.scale(-1, -1); x.drawImage(fImg, 0, 0, ts, ts); x.restore();
      ASSETS.floorCanvas = c;
    };
    fImg.src = 'bs/floor.jpg';

    CHARS.forEach(ch => {
      const im = new Image();
      im.onload = () => {
        const wc = document.createElement('canvas');
        wc.width = im.naturalWidth; wc.height = im.naturalHeight;
        const wx = wc.getContext('2d');
        wx.drawImage(im, 0, 0);
        wx.globalCompositeOperation = 'source-in';
        wx.fillStyle = '#ffffff';
        wx.fillRect(0, 0, wc.width, wc.height);
        ASSETS.portraits[ch.id] = { img: im, flash: wc };
      };
      im.src = ch.img;
    });
  }

  // ---- Runtime State ----
  const S = {
    open: false,
    phase: 'lobby', // lobby | play | levelup | chest | pause | over
    selChar: 'striker',
    time: 0,
    kills: 0,
    bossKills: 0,
    dmgDealt: 0,
    bonusPing: 0,
    lvl: 1,
    xp: 0,
    xpNext: 8,
    pendingLvl: 0,
    shake: 0,
    spawnAcc: 0,
    swarmAcc: 0,
    crateAcc: 0,
    eliteStage: 0,
    finalSpawned: false,
    orbitAng: 0,
    droneAng: 0,
    facingX: 1,
    facingY: 0,
    p: null,
    weapons: {},   // id -> { lv, evo, cd }
    passives: {},  // id -> lv
    enemies: [],
    projs: [],
    slashes: [],
    rings: [],
    gems: [],
    pickups: [],
    crates: [],
    parts: [],
    floats: [],
    levelChoices: [],
    keys: {},
    joy: { active: false, id: -1, ox: 0, oy: 0, dx: 0, dy: 0 },
    camX: 0, camY: 0,
    raf: 0,
    lastT: 0,
    bannerT: 0,
    slashFlip: 1
  };

  let root = null, cv = null, ctx = null, vw = 1280, vh = 720;
  function $(id) { return document.getElementById(id); }

  function ensureDOM() {
    if (root) return;
    loadAssets();
    root = document.createElement('div');
    root.id = 'bsRoot';
    root.hidden = true;
    root.innerHTML = `
      <canvas id="vsCanvas"></canvas>
      <div class="vs-exp-rail"><div class="vs-exp-fill" id="vsExpFill"></div></div>
      <header class="vs-hud-top">
        <div class="vs-hud-cluster">
          <span class="vs-time" id="vsTime">00:00</span>
          <span class="vs-sep">·</span>
          <span class="vs-meta" id="vsLv">Lv <b>1</b></span>
          <span class="vs-sep">·</span>
          <span class="vs-meta" id="vsKills">${T('처치')} <b>0</b></span>
          <span class="vs-sep">·</span>
          <span class="vs-meta gold" id="vsGoal">${T('목표')} <b>05:00</b></span>
        </div>
        <div class="vs-hud-actions">
          <button type="button" class="vs-btn-sm" id="vsPauseBtn">${T('일시정지')}</button>
          <button type="button" class="vs-btn-sm exit" id="vsQuitBtn">${T('나가기')}</button>
        </div>
      </header>
      <div class="vs-boss-bar" id="vsBossBar" hidden>
        <div class="vs-boss-head"><span id="vsBossName">${T('챔피언 메카')}</span><span id="vsBossHp">100%</span></div>
        <div class="vs-boss-track"><div class="vs-boss-fill" id="vsBossFill"></div></div>
      </div>
      <div class="vs-banner" id="vsBanner"></div>
      <div class="vs-loadout" id="vsLoadout"></div>
      <div class="vs-hint" id="vsHint">${T('이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc')}</div>
      <div class="vs-joy" id="vsJoy" hidden><div class="vs-joy-knob" id="vsJoyKnob"></div></div>
      <div class="vs-modal" id="vsLobby"></div>
      <div class="vs-modal" id="vsLvlModal" hidden></div>
      <div class="vs-modal" id="vsSubModal" hidden></div>
    `;
    document.body.appendChild(root);

    cv = $('vsCanvas');
    ctx = cv.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);

    $('vsPauseBtn').onclick = togglePause;
    $('vsQuitBtn').onclick = close;

    // Touch virtual joystick
    cv.addEventListener('touchstart', onTouchStart, { passive: false });
    cv.addEventListener('touchmove', onTouchMove, { passive: false });
    cv.addEventListener('touchend', onTouchEnd, { passive: false });
    cv.addEventListener('touchcancel', onTouchEnd, { passive: false });
  }

  function resizeCanvas() {
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = Math.max(320, window.innerWidth);
    vh = Math.max(320, window.innerHeight);
    cv.width = Math.floor(vw * dpr);
    cv.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function showBanner(msg, tone = '') {
    const el = $('vsBanner'); if (!el) return;
    clearTimeout(S.bannerT);
    el.textContent = msg;
    el.className = 'vs-banner ' + tone + ' show';
    S.bannerT = setTimeout(() => { el.classList.remove('show'); }, 2100);
  }

  // ---- Derived Player Stats ----
  function pStats() {
    const base = S.p.base;
    const p = S.passives;
    const dmg = base.dmg * (1 + (p.grip || 0) * 0.18);
    const cd = base.cd * Math.pow(0.90, p.core || 0);
    const area = base.area * (1 + (p.wide || 0) * 0.16);
    const spd = base.spd * (1 + (p.boots || 0) * 0.11);
    const mag = base.mag * (1 + (p.magnet || 0) * 0.42);
    const exp = base.exp * (1 + (p.magnet || 0) * 0.10);
    const arm = Math.min(0.52, base.arm + (p.armor || 0) * 0.10);
    return { dmg, cd, area, spd, mag, exp, arm };
  }

  // ---- Start Match ----
  function startMatch() {
    const spec = CHARS.find(c => c.id === S.selChar) || CHARS[0];
    S.runNo = (S.runNo || 0) + 1;
    S.time = 0; S.kills = 0; S.bossKills = 0; S.dmgDealt = 0; S.bonusPing = 0;
    S.lvl = 1; S.xp = 0; S.xpNext = 8; S.pendingLvl = 0;
    S.shake = 0; S.spawnAcc = 0; S.swarmAcc = 0; S.crateAcc = 2.0;
    S.eliteStage = 0; S.finalSpawned = false;
    S.orbitAng = 0; S.droneAng = 0; S.facingX = 1; S.facingY = 0; S.slashFlip = 1;
    S.camX = 0; S.camY = 0;
    S.p = {
      id: spec.id, name: spec.name, accent: spec.accent,
      x: 0, y: 0, r: 17,
      hp: spec.stats.hp, maxHp: spec.stats.hp,
      inv: 0, hitF: 0,
      base: spec.stats
    };
    S.weapons = {}; S.weapons[spec.startW] = { lv: 1, evo: false, cd: 0.1 };
    S.passives = {};
    S.enemies = []; S.projs = []; S.slashes = []; S.rings = [];
    S.gems = []; S.pickups = []; S.crates = []; S.parts = []; S.floats = [];
    S.keys = {}; S.joy.active = false; $('vsJoy').hidden = true;

    // Seed initial enemies & crates so action feels alive immediately!
    for (let i = 0; i < 8; i++) spawnEnemy('bot', 300 + Math.random() * 140);
    for (let i = 0; i < 5; i++) spawnCrate();

    S.phase = 'play';
    $('vsLobby').hidden = true;
    $('vsLvlModal').hidden = true;
    $('vsSubModal').hidden = true;
    $('vsBossBar').hidden = true;
    renderHUD();
    renderLoadout();
    showBanner(T('5분 생존 후 마스터 오토마톤을 제압하세요!'));
    sfx('shoot');
  }

  // ---- Spawning ----
  function spawnEnemy(kind, distOverride, ox, oy) {
    if (S.enemies.length >= 195 && kind !== 'elite' && kind !== 'final') return;
    const ang = Math.random() * Math.PI * 2;
    const dist = distOverride || (Math.hypot(vw, vh) * 0.56 + 40);
    const x = ox !== undefined ? ox : S.p.x + Math.cos(ang) * dist;
    const y = oy !== undefined ? oy : S.p.y + Math.sin(ang) * dist;
    const m = S.time / 60;
    const hpScale = 1 + m * 0.42 + (m * m) * 0.08;

    let def;
    if (kind === 'bot')    def = { r: 14, hp: 16 * hpScale, spd: 86 + m * 9,  dmg: 9 + m * 2.5,  xp: 1, col: '#f8fafc' };
    if (kind === 'dart')   def = { r: 12, hp: 11 * hpScale, spd: 148 + m * 12, dmg: 8 + m * 2,   xp: 2, col: '#fb923c' };
    if (kind === 'bumper') def = { r: 22, hp: 58 * hpScale, spd: 62 + m * 6,  dmg: 15 + m * 3.5, xp: 5, col: '#dc2626' };
    if (kind === 'swarm')  def = { r: 11, hp: 10 * hpScale, spd: 205,         dmg: 8 + m * 2,    xp: 2, col: '#f43f5e' };
    if (kind === 'elite')  def = { r: 30, hp: 380 * hpScale, spd: 96 + m * 6, dmg: 20 + m * 4,   xp: 24, col: '#f59e0b', boss: true, name: T('서브 로봇 대장') };
    if (kind === 'final')  def = { r: 42, hp: 2200,          spd: 108,        dmg: 28,           xp: 60, col: '#fbbf24', boss: true, final: true, name: T('마스터 오토마톤') };

    const e = {
      id: Math.random(), kind, x, y, r: def.r,
      hp: def.hp, maxHp: def.hp, spd: def.spd, dmg: def.dmg, xp: def.xp,
      col: def.col, hitF: 0, knockX: 0, knockY: 0,
      boss: !!def.boss, final: !!def.final, name: def.name || '',
      orbitCd: 0, chargeT: 2.5, vx: 0, vy: 0, ph: Math.random() * 6.28
    };
    if (kind === 'swarm') {
      const a = Math.atan2(S.p.y - y, S.p.x - x);
      e.vx = Math.cos(a) * def.spd;
      e.vy = Math.sin(a) * def.spd;
      e.life = 9;
    }
    S.enemies.push(e);
  }

  function spawnSwarm() {
    const side = Math.floor(Math.random() * 4);
    const pad = Math.hypot(vw, vh) * 0.54;
    const baseAng = side * Math.PI * 0.5 + (Math.random() - 0.5) * 0.6;
    const cx = S.p.x + Math.cos(baseAng) * pad;
    const cy = S.p.y + Math.sin(baseAng) * pad;
    const dir = Math.atan2(S.p.y - cy, S.p.x - cx);
    const px = -Math.sin(dir), py = Math.cos(dir);
    for (let i = -3; i <= 3; i++) {
      spawnEnemy('swarm', 0, cx + px * i * 28, cy + py * i * 28);
    }
    showBanner(T('박쥐 공 편대 급습!'), 'bad');
  }

  function spawnCrate() {
    if (S.crates.length >= 12) return;
    const a = Math.random() * Math.PI * 2;
    const d = 240 + Math.random() * 380;
    S.crates.push({ x: S.p.x + Math.cos(a) * d, y: S.p.y + Math.sin(a) * d, r: 16, hp: 18, hitF: 0 });
  }

  // ---- Combat Helpers ----
  function addPart(x, y, col, cnt = 5, spd = 140) {
    if (S.parts.length > 140) return;
    for (let i = 0; i < cnt; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.75) * spd;
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5 + Math.random() * 3, col, t: 0.25 + Math.random() * 0.25, mt: 0.5 });
    }
  }
  function addFloat(x, y, txt, col = '#ffffff', big = false) {
    if (S.floats.length > 72) return;
    S.floats.push({ x: x + (Math.random() - 0.5) * 14, y, vy: big ? -58 : -44, txt, col, big, t: 0.55 });
  }

  function dropGem(x, y, val) {
    if (S.gems.length >= 260) {
      // Merge into an existing gem so zero EXP is lost and FPS stays crisp
      S.gems[0].val += val;
      return;
    }
    const kind = val >= 20 ? 2 : val >= 5 ? 1 : 0;
    S.gems.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10, val, kind, mag: false, bob: Math.random() * 6.28 });
  }

  function damageEnemy(e, rawDmg, kx = 0, ky = 0, isCrit = false) {
    if (e.hp <= 0) return;
    const dmg = Math.max(1, Math.round(rawDmg));
    e.hp -= dmg;
    e.hitF = 0.09;
    S.dmgDealt += dmg;
    const km = e.boss ? 0.14 : e.kind === 'bumper' ? 0.38 : 1.0;
    e.knockX += kx * km;
    e.knockY += ky * km;
    addFloat(e.x, e.y - e.r, isCrit ? `${dmg}!` : String(dmg), isCrit ? '#fbbf24' : '#f8fafc', isCrit);

    if (e.hp <= 0) {
      S.kills++;
      addPart(e.x, e.y, e.col, e.boss ? 22 : 7, e.boss ? 260 : 155);
      dropGem(e.x, e.y, e.xp);
      sfx('kill');
      if (e.boss) {
        S.bossKills++;
        S.shake = Math.max(S.shake, 11);
        S.pickups.push({ x: e.x, y: e.y, kind: 'chest', r: 20, bob: 0 });
        if (e.final) {
          finishMatch(true);
        } else {
          showBanner(T('서브 로봇 대장 제압! 황금 상자 드랍!'), 'ok');
        }
      } else if (Math.random() < 0.012) {
        S.pickups.push({ x: e.x, y: e.y, kind: Math.random() < 0.65 ? 'drink' : 'magnet', r: 14, bob: 0 });
      }
    } else {
      sfx('hit');
    }
  }

  function hurtPlayer(dmg) {
    if (S.p.inv > 0 || S.phase !== 'play') return;
    const st = pStats();
    const real = Math.max(1, Math.round(dmg * (1 - st.arm)));
    S.p.hp = Math.max(0, S.p.hp - real);
    S.p.inv = 0.55;
    S.p.hitF = 0.14;
    S.shake = Math.max(S.shake, 8);
    addFloat(S.p.x, S.p.y - 26, `-${real}`, '#f87171', true);
    addPart(S.p.x, S.p.y, '#ef4444', 8, 150);
    sfx('hurt');
    if (S.p.hp <= 0) finishMatch(false);
  }

  function findNearestEnemy(x, y, maxD = 760) {
    let best = null, bd = maxD * maxD;
    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i]; if (e.hp <= 0) continue;
      const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  }

  // ---- Weapon Auto-Attack Logic ----
  function updateWeapons(dt) {
    const st = pStats();
    S.orbitAng += dt * (S.weapons.orbit && S.weapons.orbit.evo ? 5.6 : 3.2 + ((S.weapons.orbit && S.weapons.orbit.lv) || 0) * 0.25);
    S.droneAng += dt * 1.9;

    // Orbital Rackets continuous contact
    if (S.weapons.orbit) {
      const w = S.weapons.orbit;
      const count = w.evo ? 5 : Math.min(4, 1 + Math.ceil(w.lv * 0.65));
      const rad = (w.evo ? 108 : 84 + w.lv * 6) * st.area;
      const orbR = (w.evo ? 21 : 15) * st.area;
      const dmg = (w.evo ? 34 : 13 + w.lv * 5) * st.dmg;
      for (let k = 0; k < count; k++) {
        const a = S.orbitAng + (Math.PI * 2 * k) / count;
        const ox = S.p.x + Math.cos(a) * rad;
        const oy = S.p.y + Math.sin(a) * rad;
        for (let i = 0; i < S.enemies.length; i++) {
          const e = S.enemies[i]; if (e.hp <= 0 || e.orbitCd > 0) continue;
          const dx = e.x - ox, dy = e.y - oy;
          const rr = e.r + orbR;
          if (dx * dx + dy * dy <= rr * rr) {
            const dl = Math.hypot(dx, dy) || 1;
            damageEnemy(e, dmg, (dx / dl) * 230, (dy / dl) * 230, w.evo);
            e.orbitCd = w.evo ? 0.22 : 0.34;
            addPart(ox, oy, w.evo ? '#fbbf24' : '#38bdf8', 3, 95);
          }
        }
        // Break crates too
        for (let i = S.crates.length - 1; i >= 0; i--) {
          const c = S.crates[i];
          if ((c.x - ox) ** 2 + (c.y - oy) ** 2 <= (c.r + orbR) ** 2) hitCrate(i, dmg);
        }
      }
    }

    // Cooldown-driven weapons
    for (const id in S.weapons) {
      const w = S.weapons[id];
      if (id === 'orbit') continue;
      w.cd -= dt;
      if (w.cd > 0) continue;

      if (id === 'drive') {
        const tgt = findNearestEnemy(S.p.x, S.p.y, 760);
        const ang = tgt ? Math.atan2(tgt.y - S.p.y, tgt.x - S.p.x) : Math.atan2(S.facingY, S.facingX);
        const shots = w.evo ? 3 : (w.lv >= 4 ? 2 : 1);
        const dmg = (w.evo ? 38 : 14 + w.lv * 6) * st.dmg;
        const pierce = w.evo ? 5 : Math.min(3, Math.floor((w.lv + 1) / 2));
        for (let i = 0; i < shots; i++) {
          const off = shots === 1 ? 0 : (i - (shots - 1) / 2) * 0.16;
          const a = ang + off;
          S.projs.push({
            x: S.p.x, y: S.p.y, vx: Math.cos(a) * (w.evo ? 760 : 610), vy: Math.sin(a) * (w.evo ? 760 : 610),
            r: (w.evo ? 10 : 7) * st.area, dmg, pierce, bounce: 0,
            life: 1.4, col: w.evo ? '#fbbf24' : '#f97316', hitIds: {}, evo: w.evo
          });
        }
        w.cd = (w.evo ? 0.24 : Math.max(0.28, 0.62 - w.lv * 0.06)) * st.cd;
        sfx('shoot');
      } else if (id === 'slash') {
        const baseAng = Math.atan2(S.facingY, S.facingX);
        const sides = (w.evo || w.lv >= 3) ? 2 : 1;
        const reach = (w.evo ? 155 : 104 + w.lv * 14) * st.area;
        const dmg = (w.evo ? 48 : 22 + w.lv * 8) * st.dmg;
        const arc = w.evo ? 1.8 : 1.35;
        for (let s = 0; s < sides; s++) {
          const a = s === 0 ? baseAng : baseAng + Math.PI;
          S.slashes.push({ x: S.p.x, y: S.p.y, ang: a, reach, arc, t: 0.22, mt: 0.22, col: w.evo ? '#fbbf24' : '#10b981', evo: w.evo });
          for (let i = 0; i < S.enemies.length; i++) {
            const e = S.enemies[i]; if (e.hp <= 0) continue;
            const dx = e.x - S.p.x, dy = e.y - S.p.y;
            const d = Math.hypot(dx, dy);
            if (d <= reach + e.r) {
              let diff = Math.abs(Math.atan2(dy, dx) - a);
              if (diff > Math.PI) diff = Math.PI * 2 - diff;
              if (diff <= arc * 0.58) {
                damageEnemy(e, dmg, (dx / (d || 1)) * 270, (dy / (d || 1)) * 270, w.evo);
              }
            }
          }
          for (let i = S.crates.length - 1; i >= 0; i--) {
            const c = S.crates[i];
            if (Math.hypot(c.x - S.p.x, c.y - S.p.y) <= reach + c.r) hitCrate(i, dmg);
          }
        }
        S.slashFlip *= -1;
        w.cd = (w.evo ? 0.52 : Math.max(0.58, 1.05 - w.lv * 0.08)) * st.cd;
        sfx('slash');
      } else if (id === 'net') {
        const rad = (w.evo ? 190 : 122 + w.lv * 16) * st.area;
        const dmg = (w.evo ? 36 : 16 + w.lv * 6) * st.dmg;
        S.rings.push({ x: S.p.x, y: S.p.y, r: 16, maxR: rad, t: 0.34, mt: 0.34, col: w.evo ? '#38bdf8' : '#60a5fa', evo: w.evo });
        for (let i = 0; i < S.enemies.length; i++) {
          const e = S.enemies[i]; if (e.hp <= 0) continue;
          const dx = e.x - S.p.x, dy = e.y - S.p.y, d = Math.hypot(dx, dy);
          if (d <= rad + e.r) {
            damageEnemy(e, dmg, (dx / (d || 1)) * 310, (dy / (d || 1)) * 310, w.evo);
          }
        }
        for (let i = S.crates.length - 1; i >= 0; i--) {
          const c = S.crates[i];
          if (Math.hypot(c.x - S.p.x, c.y - S.p.y) <= rad + c.r) hitCrate(i, dmg);
        }
        w.cd = (w.evo ? 0.92 : Math.max(1.1, 2.05 - w.lv * 0.16)) * st.cd;
        sfx('pulse');
      } else if (id === 'bounce') {
        const count = w.evo ? 3 : (w.lv >= 4 ? 2 : 1);
        const dmg = (w.evo ? 42 : 18 + w.lv * 7) * st.dmg;
        for (let i = 0; i < count; i++) {
          const tgt = findNearestEnemy(S.p.x, S.p.y, 700);
          const a = (tgt ? Math.atan2(tgt.y - S.p.y, tgt.x - S.p.x) : Math.random() * 6.28) + (i - (count - 1) / 2) * 0.5;
          S.projs.push({
            x: S.p.x, y: S.p.y, vx: Math.cos(a) * 510, vy: Math.sin(a) * 510,
            r: (w.evo ? 13 : 9) * st.area, dmg, pierce: 0, bounce: w.evo ? 7 : 3 + w.lv,
            life: 2.6, col: w.evo ? '#fde047' : '#f43f5e', hitIds: {}, evo: w.evo
          });
        }
        w.cd = (w.evo ? 0.95 : Math.max(1.0, 1.85 - w.lv * 0.14)) * st.cd;
        sfx('shoot');
      } else if (id === 'drone') {
        const count = w.evo ? 2 : 1;
        const dmg = (w.evo ? 30 : 12 + w.lv * 5) * st.dmg;
        for (let d = 0; d < count; d++) {
          const da = S.droneAng + d * Math.PI;
          const dx = S.p.x + Math.cos(da) * 62;
          const dy = S.p.y + Math.sin(da) * 62;
          const tgt = findNearestEnemy(dx, dy, 650);
          if (tgt) {
            const a = Math.atan2(tgt.y - dy, tgt.x - dx);
            S.projs.push({
              x: dx, y: dy, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680,
              r: (w.evo ? 8 : 6) * st.area, dmg, pierce: w.evo ? 2 : 1, bounce: 0,
              life: 1.1, col: w.evo ? '#fbbf24' : '#38bdf8', hitIds: {}, evo: w.evo
            });
          }
        }
        w.cd = (w.evo ? 0.18 : Math.max(0.24, 0.56 - w.lv * 0.06)) * st.cd;
      }
    }
  }

  function hitCrate(idx, dmg) {
    const c = S.crates[idx]; if (!c) return;
    c.hp -= dmg;
    c.hitF = 0.1;
    if (c.hp <= 0) {
      S.crates.splice(idx, 1);
      addPart(c.x, c.y, '#d97706', 9, 140);
      const r = Math.random();
      if (r < 0.45) S.pickups.push({ x: c.x, y: c.y, kind: 'drink', r: 14, bob: 0 });
      else if (r < 0.7) S.pickups.push({ x: c.x, y: c.y, kind: 'magnet', r: 14, bob: 0 });
      else S.pickups.push({ x: c.x, y: c.y, kind: 'coin', r: 13, bob: 0 });
      sfx('kill');
    }
  }

  // ---- XP / Level-Up / Evolution ----
  function gainXp(v) {
    const st = pStats();
    S.xp += v * st.exp;
    while (S.xp >= S.xpNext) {
      S.xp -= S.xpNext;
      S.lvl++;
      S.xpNext = Math.round(S.xpNext * 1.32 + 5);
      S.pendingLvl++;
    }
    if (S.pendingLvl > 0 && S.phase === 'play') openLevelUp();
  }

  function buildChoices() {
    const opts = [];
    // First offer any ready EVOLUTIONS!
    WEAPON_KEYS.forEach(id => {
      const w = S.weapons[id];
      if (w && w.lv >= 5 && !w.evo && (S.passives[WEAPONS[id].pair] || 0) >= 1) {
        opts.push({ type: 'evo', id, prio: 100 });
      }
    });
    // Upgradeable weapons & new weapons (max 6)
    const wCount = Object.keys(S.weapons).length;
    WEAPON_KEYS.forEach(id => {
      const w = S.weapons[id];
      if (w && w.lv < 5) opts.push({ type: 'w_up', id, lv: w.lv + 1, prio: 2 });
      else if (!w && wCount < 6) opts.push({ type: 'w_new', id, lv: 1, prio: 1.5 });
    });
    // Upgradeable passives & new passives (max 6)
    const pCount = Object.keys(S.passives).length;
    PASSIVE_KEYS.forEach(id => {
      const lv = S.passives[id] || 0;
      if (lv > 0 && lv < 5) opts.push({ type: 'p_up', id, lv: lv + 1, prio: 1.2 });
      else if (lv === 0 && pCount < 6) opts.push({ type: 'p_new', id, lv: 1, prio: 1.0 });
    });

    const evos = opts.filter(o => o.type === 'evo');
    const rest = opts.filter(o => o.type !== 'evo').sort(() => Math.random() - 0.5);
    const out = evos.concat(rest).slice(0, 3);
    while (out.length < 3) out.push({ type: 'bonus', id: out.length === 1 ? 'heal' : 'ping' });
    return out;
  }

  function openLevelUp() {
    S.pendingLvl--;
    S.phase = 'levelup';
    S.levelChoices = buildChoices();
    sfx('lvl');
    const m = $('vsLvlModal');
    m.hidden = false;
    m.innerHTML = `
      <div class="vs-lvl-box">
        <div class="vs-lvl-head">
          <h3>${T('레벨 업!')} Lv ${S.lvl}</h3>
          <span>${T('카드 클릭 또는 1 · 2 · 3')}</span>
        </div>
        <div class="vs-card-grid">
          ${S.levelChoices.map((c, idx) => {
            if (c.type === 'evo') {
              const w = WEAPONS[c.id];
              return `<button type="button" class="vs-up-card evo" data-ui="${idx}">
                <div class="vs-up-top"><div class="vs-up-ic"><img src="${w.img}" alt="${T(w.evoName)}"></div><span class="vs-up-key">${idx + 1}</span></div>
                <div class="vs-up-kind">${T('★ 진화 가능')}</div>
                <div class="vs-up-name">${T(w.evoName)}</div>
                <div class="vs-up-desc">${T(w.evoDesc)}</div>
              </button>`;
            }
            if (c.type === 'w_new' || c.type === 'w_up') {
              const w = WEAPONS[c.id];
              return `<button type="button" class="vs-up-card" data-ui="${idx}">
                <div class="vs-up-top"><div class="vs-up-ic"><img src="${w.img}" alt="${T(w.name)}"></div><span class="vs-up-key">${idx + 1}</span></div>
                <div class="vs-up-kind">${c.type === 'w_new' ? T('새 무기') : `${T('무기')} · Lv ${c.lv - 1} → ${c.lv}`}</div>
                <div class="vs-up-name">${T(w.name)}</div>
                <div class="vs-up-desc">${T(w.desc)}<br>${T('진화 짝')}: ${T(PASSIVES[w.pair].name)}</div>
              </button>`;
            }
            if (c.type === 'p_new' || c.type === 'p_up') {
              const p = PASSIVES[c.id];
              return `<button type="button" class="vs-up-card" data-ui="${idx}">
                <div class="vs-up-top"><div class="vs-up-ic">${p.svg}</div><span class="vs-up-key">${idx + 1}</span></div>
                <div class="vs-up-kind pass">${c.type === 'p_new' ? T('새 특성') : `${T('특성')} · Lv ${c.lv - 1} → ${c.lv}`}</div>
                <div class="vs-up-name">${T(p.name)}</div>
                <div class="vs-up-desc">${T(p.desc)}</div>
              </button>`;
            }
            return `<button type="button" class="vs-up-card" data-ui="${idx}">
              <div class="vs-up-top"><div class="vs-up-ic">${c.id === 'heal' ? PASSIVE_SVG.heal : PASSIVE_SVG.ping}</div><span class="vs-up-key">${idx + 1}</span></div>
              <div class="vs-up-kind pass">${T('보급')}</div>
              <div class="vs-up-name">${T(c.id === 'heal' ? '이온 음료' : '보너스 메달')}</div>
              <div class="vs-up-desc">${T(c.id === 'heal' ? '체력을 40 회복합니다.' : '보너스 +20 핑을 챙깁니다.')}</div>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;
    m.querySelectorAll('[data-ui]').forEach(b => b.onclick = () => pickLevelChoice(+b.dataset.ui));
  }

  function pickLevelChoice(idx) {
    if (S.phase !== 'levelup') return;
    const c = S.levelChoices[idx]; if (!c) return;
    if (c.type === 'evo') {
      S.weapons[c.id].evo = true;
      S.weapons[c.id].cd = 0.05;
      sfx('evo');
      showBanner(`★ ${T(WEAPONS[c.id].evoName)} ${T('진화 완료!')}`, 'ok');
    } else if (c.type === 'w_new') {
      S.weapons[c.id] = { lv: 1, evo: false, cd: 0.08 };
    } else if (c.type === 'w_up') {
      S.weapons[c.id].lv++;
    } else if (c.type === 'p_new' || c.type === 'p_up') {
      S.passives[c.id] = (S.passives[c.id] || 0) + 1;
      if (c.id === 'armor') { S.p.maxHp += 25; S.p.hp = Math.min(S.p.maxHp, S.p.hp + 25); }
    } else if (c.id === 'heal') {
      S.p.hp = Math.min(S.p.maxHp, S.p.hp + 40);
      sfx('heal');
    } else if (c.id === 'ping') {
      S.bonusPing += 20;
    }

    $('vsLvlModal').hidden = true;
    renderLoadout();
    renderHUD();
    if (S.pendingLvl > 0) openLevelUp();
    else S.phase = 'play';
  }

  function openChest() {
    S.phase = 'chest';
    sfx('evo');
    // Check for ready evolution first!
    const evoId = WEAPON_KEYS.find(id => S.weapons[id] && S.weapons[id].lv >= 5 && !S.weapons[id].evo && (S.passives[WEAPONS[id].pair] || 0) >= 1);
    let title = T('황금 보물 상자!');
    let sub = '';
    if (evoId) {
      S.weapons[evoId].evo = true;
      title = `★ ${T(WEAPONS[evoId].evoName)}`;
      sub = T('무기가 최종 진화했습니다! 보너스 +30 핑 획득');
      S.bonusPing += 30;
    } else {
      const upId = Object.keys(S.weapons).find(id => S.weapons[id].lv < 5);
      if (upId) {
        S.weapons[upId].lv = Math.min(5, S.weapons[upId].lv + 1);
        title = `${T(WEAPONS[upId].name)} Lv ${S.weapons[upId].lv}`;
        sub = T('무기 즉시 강화 + 체력 +30 회복 + 25 핑');
      } else {
        title = T('보물 보급품!');
        sub = T('체력 전부 회복 + 보너스 +40 핑');
      }
      S.p.hp = Math.min(S.p.maxHp, S.p.hp + (upId ? 30 : S.p.maxHp));
      S.bonusPing += upId ? 25 : 40;
    }
    renderLoadout();
    const m = $('vsSubModal');
    m.hidden = false;
    m.innerHTML = `
      <div class="vs-sum-box win">
        <div class="vs-sum-kicker">TREASURE CHEST</div>
        <h3>${title}</h3>
        <p class="vs-sum-sub">${sub}</p>
        <div class="vs-sum-acts">
          <button type="button" class="vs-cta" id="vsChestOk">${T('계속 싸우기')}</button>
        </div>
      </div>
    `;
    $('vsChestOk').onclick = () => { m.hidden = true; S.phase = 'play'; };
  }

  // ---- Main Simulation Tick ----
  function update(dt) {
    S.time += dt;

    // Movement input
    let ix = 0, iy = 0;
    if (S.keys.KeyW || S.keys.ArrowUp) iy -= 1;
    if (S.keys.KeyS || S.keys.ArrowDown) iy += 1;
    if (S.keys.KeyA || S.keys.ArrowLeft) ix -= 1;
    if (S.keys.KeyD || S.keys.ArrowRight) ix += 1;
    if (S.joy.active) { ix += S.joy.dx; iy += S.joy.dy; }
    const len = Math.hypot(ix, iy);
    if (len > 0.08) {
      ix /= Math.max(1, len); iy /= Math.max(1, len);
      S.facingX = ix / (Math.hypot(ix, iy) || 1);
      S.facingY = iy / (Math.hypot(ix, iy) || 1);
    }
    const st = pStats();
    S.p.x += ix * st.spd * dt;
    S.p.y += iy * st.spd * dt;
    if (S.p.inv > 0) S.p.inv = Math.max(0, S.p.inv - dt);
    if (S.p.hitF > 0) S.p.hitF = Math.max(0, S.p.hitF - dt);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 28);

    // Smooth camera
    S.camX += (S.p.x - S.camX) * Math.min(1, dt * 10);
    S.camY += (S.p.y - S.camY) * Math.min(1, dt * 10);

    // Escalating Wave Director
    const m = S.time / 60;
    const rate = Math.max(0.18, 0.92 - m * 0.14);
    S.spawnAcc += dt;
    if (S.spawnAcc >= rate) {
      S.spawnAcc = 0;
      const batch = Math.min(6, 1 + Math.floor(m * 1.15));
      for (let i = 0; i < batch; i++) {
        const r = Math.random();
        let kind = 'bot';
        if (m >= 1.2 && r < 0.22) kind = 'bumper';
        else if (m >= 0.45 && r < 0.48) kind = 'dart';
        spawnEnemy(kind);
      }
    }
    S.swarmAcc += dt;
    if (S.time >= 42 && S.swarmAcc >= Math.max(18, 30 - m * 2)) {
      S.swarmAcc = 0;
      spawnSwarm();
    }
    S.crateAcc += dt;
    if (S.crateAcc >= 9) { S.crateAcc = 0; spawnCrate(); }

    // Elites every 60s (1:00, 2:00, 3:00, 4:00)
    const nextElite = [60, 120, 180, 240];
    if (S.eliteStage < nextElite.length && S.time >= nextElite[S.eliteStage]) {
      S.eliteStage++;
      spawnEnemy('elite');
      sfx('boss');
      showBanner(T('⚠ 서브 로봇 대장 출현! (처치 시 황금 상자)'), 'bad');
    }
    // Final boss at 5:00
    if (!S.finalSpawned && S.time >= TARGET_TIME) {
      S.finalSpawned = true;
      spawnEnemy('final');
      sfx('boss');
      showBanner(T('👑 최종 보스 마스터 오토마톤 강림!'), 'bad');
    }

    // Weapons
    updateWeapons(dt);

    // Projectiles
    for (let i = S.projs.length - 1; i >= 0; i--) {
      const pr = S.projs[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (pr.life <= 0) { S.projs.splice(i, 1); continue; }
      let dead = false;
      for (let j = 0; j < S.enemies.length; j++) {
        const e = S.enemies[j]; if (e.hp <= 0 || pr.hitIds[e.id]) continue;
        const dx = e.x - pr.x, dy = e.y - pr.y, rr = e.r + pr.r;
        if (dx * dx + dy * dy <= rr * rr) {
          pr.hitIds[e.id] = 1;
          const dl = Math.hypot(pr.vx, pr.vy) || 1;
          damageEnemy(e, pr.dmg, (pr.vx / dl) * 145, (pr.vy / dl) * 145, pr.evo);
          addPart(pr.x, pr.y, pr.col, 3, 90);
          if (pr.bounce > 0) {
            pr.bounce--;
            const nxt = findNearestEnemy(pr.x, pr.y, 440);
            if (nxt && nxt.id !== e.id) {
              const a = Math.atan2(nxt.y - pr.y, nxt.x - pr.x);
              pr.vx = Math.cos(a) * 560; pr.vy = Math.sin(a) * 560;
              delete pr.hitIds[nxt.id];
            } else { pr.vx = -pr.vx; pr.vy = -pr.vy; }
          } else if (pr.pierce > 0) {
            pr.pierce--;
          } else {
            dead = true; break;
          }
        }
      }
      if (!dead) {
        for (let j = S.crates.length - 1; j >= 0; j--) {
          const c = S.crates[j];
          if ((c.x - pr.x) ** 2 + (c.y - pr.y) ** 2 <= (c.r + pr.r) ** 2) {
            hitCrate(j, pr.dmg);
            if (pr.pierce <= 0 && pr.bounce <= 0) { dead = true; break; }
          }
        }
      }
      if (dead) S.projs.splice(i, 1);
    }

    // Slashes / Rings fade
    for (let i = S.slashes.length - 1; i >= 0; i--) { S.slashes[i].t -= dt; if (S.slashes[i].t <= 0) S.slashes.splice(i, 1); }
    for (let i = S.rings.length - 1; i >= 0; i--) {
      const r = S.rings[i];
      r.t -= dt;
      r.r = r.maxR * (1 - r.t / r.mt);
      if (r.t <= 0) S.rings.splice(i, 1);
    }

    // Enemies update & collision
    let bossRef = null;
    for (let i = S.enemies.length - 1; i >= 0; i--) {
      const e = S.enemies[i];
      if (e.hp <= 0) { S.enemies.splice(i, 1); continue; }
      if (e.boss && (!bossRef || e.final)) bossRef = e;
      if (e.hitF > 0) e.hitF -= dt;
      if (e.orbitCd > 0) e.orbitCd -= dt;
      e.ph += dt * 5;

      if (e.kind === 'swarm') {
        e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt;
        if (e.life <= 0) { S.enemies.splice(i, 1); continue; }
      } else {
        const dx = S.p.x - e.x, dy = S.p.y - e.y, d = Math.hypot(dx, dy) || 1;
        let sp = e.spd;
        if (e.boss) {
          e.chargeT -= dt;
          if (e.chargeT < 0.7 && e.chargeT > 0) sp *= 1.95;
          if (e.chargeT <= 0) e.chargeT = e.final ? 3.2 : 4.2;
        }
        e.x += (dx / d) * sp * dt;
        e.y += (dy / d) * sp * dt;
        // Teleport stragglers back closer so action stays lively
        if (!e.boss && d > 1150) {
          const a = Math.random() * Math.PI * 2;
          e.x = S.p.x + Math.cos(a) * 680; e.y = S.p.y + Math.sin(a) * 520;
        }
      }
      e.x += e.knockX * dt; e.y += e.knockY * dt;
      e.knockX *= Math.pow(0.002, dt); e.knockY *= Math.pow(0.002, dt);

      // Player touch
      const pdx = S.p.x - e.x, pdy = S.p.y - e.y, rr = S.p.r + e.r - 4;
      if (pdx * pdx + pdy * pdy <= rr * rr) hurtPlayer(e.dmg);
    }

    // Light neighbor separation so swarms look organic instead of stacking to 1 pixel
    const n = S.enemies.length;
    for (let i = 0; i < n; i++) {
      const a = S.enemies[i];
      for (let j = i + 1; j < Math.min(n, i + 12); j++) {
        const b = S.enemies[j];
        const dx = b.x - a.x, dy = b.y - a.y, md = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.1 && d2 < md * md) {
          const d = Math.sqrt(d2), push = (md - d) * 0.25;
          const nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }

    // Gems pickup & magnet
    const mr2 = st.mag * st.mag;
    for (let i = S.gems.length - 1; i >= 0; i--) {
      const g = S.gems[i]; g.bob += dt * 4;
      const dx = S.p.x - g.x, dy = S.p.y - g.y, d2 = dx * dx + dy * dy;
      if (d2 <= mr2) g.mag = true;
      if (g.mag) {
        const d = Math.sqrt(d2) || 1;
        const sp = 560;
        g.x += (dx / d) * sp * dt; g.y += (dy / d) * sp * dt;
      }
      if (d2 <= (S.p.r + 12) ** 2) {
        const v = g.val;
        S.gems.splice(i, 1);
        sfx('gem');
        gainXp(v);
      }
    }

    // Special pickups
    for (let i = S.pickups.length - 1; i >= 0; i--) {
      const pk = S.pickups[i]; pk.bob += dt * 4.5;
      const dx = S.p.x - pk.x, dy = S.p.y - pk.y;
      if (dx * dx + dy * dy <= (S.p.r + pk.r + 6) ** 2) {
        S.pickups.splice(i, 1);
        if (pk.kind === 'drink') {
          S.p.hp = Math.min(S.p.maxHp, S.p.hp + 38);
          addFloat(S.p.x, S.p.y - 28, '+38 HP', '#34d399', true);
          sfx('heal');
        } else if (pk.kind === 'magnet') {
          S.gems.forEach(g => { g.mag = true; });
          showBanner(T('자석 코어 발동! 전체 보석 흡수!'), 'ok');
          sfx('magnet');
        } else if (pk.kind === 'coin') {
          S.bonusPing += 8;
          addFloat(S.p.x, S.p.y - 28, `+8 ${T('핑')}`, '#fbbf24', true);
          sfx('gem');
        } else if (pk.kind === 'chest') {
          openChest();
        }
      }
    }

    // Crate hit flash
    S.crates.forEach(c => { if (c.hitF > 0) c.hitF -= dt; });
    // Particles & floating texts
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const p = S.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; p.t -= dt;
      if (p.t <= 0) S.parts.splice(i, 1);
    }
    for (let i = S.floats.length - 1; i >= 0; i--) {
      const f = S.floats[i]; f.y += f.vy * dt; f.vy *= 0.94; f.t -= dt;
      if (f.t <= 0) S.floats.splice(i, 1);
    }

    // Boss bar UI
    const bb = $('vsBossBar');
    if (bossRef) {
      bb.hidden = false;
      const pct = Math.max(0, Math.min(100, (bossRef.hp / bossRef.maxHp) * 100));
      $('vsBossName').textContent = bossRef.name;
      $('vsBossHp').textContent = `${Math.ceil(pct)}%`;
      $('vsBossFill').style.width = pct + '%';
    } else bb.hidden = true;

    renderHUD();
  }

  // ---- Canvas Renderer ----
  function drawCourtLines(ox, oy) {
    // Paint subtle crisp ITTF tournament markings anchored to world coordinates
    const startX = Math.floor((ox - WORLD_TILE) / WORLD_TILE) * WORLD_TILE;
    const startY = Math.floor((oy - WORLD_TILE) / WORLD_TILE) * WORLD_TILE;
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 3;
    for (let wx = startX; wx <= ox + vw + WORLD_TILE; wx += WORLD_TILE) {
      for (let wy = startY; wy <= oy + vh + WORLD_TILE; wy += WORLD_TILE) {
        const sx = wx - ox, sy = wy - oy;
        // Court outline rectangle
        ctx.strokeRect(sx + 90, sy + 90, WORLD_TILE - 180, WORLD_TILE - 180);
        // Center net dashed line
        ctx.save();
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(sx + 90, sy + WORLD_TILE / 2);
        ctx.lineTo(sx + WORLD_TILE - 90, sy + WORLD_TILE / 2);
        ctx.stroke();
        ctx.restore();
        // Center circle emblem
        ctx.beginPath();
        ctx.arc(sx + WORLD_TILE / 2, sy + WORLD_TILE / 2, 74, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, vw, vh);
    const shX = S.shake > 0 ? (Math.random() - 0.5) * S.shake * 2 : 0;
    const shY = S.shake > 0 ? (Math.random() - 0.5) * S.shake * 2 : 0;
    const ox = S.camX - vw / 2 + shX;
    const oy = S.camY - vh / 2 + shY;

    // 1. Seamless Taraflex floor texture
    if (ASSETS.floorCanvas) {
      const tw = ASSETS.floorCanvas.width, th = ASSETS.floorCanvas.height;
      const sx0 = -(((ox % tw) + tw) % tw);
      const sy0 = -(((oy % th) + th) % th);
      for (let x = sx0; x < vw; x += tw) {
        for (let y = sy0; y < vh; y += th) ctx.drawImage(ASSETS.floorCanvas, x, y);
      }
    } else {
      ctx.fillStyle = '#132136';
      ctx.fillRect(0, 0, vw, vh);
    }

    drawCourtLines(ox, oy);

    if (!S.p) return;

    // 2. Electric Check-Net Shockwave Rings
    S.rings.forEach(r => {
      const a = Math.max(0, r.t / r.mt);
      ctx.save();
      ctx.globalAlpha = a * 0.88;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = r.evo ? 11 * a + 3 : 7 * a + 2;
      ctx.beginPath(); ctx.arc(r.x - ox, r.y - oy, r.r, 0, Math.PI * 2); ctx.stroke();
      // Dashed net-mesh inner ring
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(r.x - ox, r.y - oy, r.r * 0.86, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = r.col;
      ctx.globalAlpha = a * 0.12;
      ctx.beginPath(); ctx.arc(r.x - ox, r.y - oy, r.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // 3. Ping-Pong Ball Baskets (Breakable Crates)
    S.crates.forEach(c => {
      const x = c.x - ox, y = c.y - oy;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) return;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(x, y + 15, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
      // Yellow plastic sports basket
      ctx.fillStyle = c.hitF > 0 ? '#ffffff' : '#d97706';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 15, y - 6); ctx.lineTo(x + 15, y - 6);
      ctx.lineTo(x + 12, y + 13); ctx.lineTo(x - 12, y + 13);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Tiny balls peeking out on top
      if (c.hitF <= 0) {
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
        [[-7, -7], [0, -9], [7, -7], [-3, -4], [4, -4]].forEach(([bx, by]) => {
          ctx.beginPath(); ctx.arc(x + bx, y + by, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
      }
    });

    // 4. EXP Gems (Glowing 3-Star Ping-Pong Shards)
    S.gems.forEach(g => {
      const x = g.x - ox, y = g.y - oy + Math.sin(g.bob) * 2;
      if (x < -20 || x > vw + 20 || y < -20 || y > vh + 20) return;
      ctx.fillStyle = g.kind === 2 ? '#f43f5e' : g.kind === 1 ? '#10b981' : '#38bdf8';
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      const sz = g.kind === 2 ? 7 : g.kind === 1 ? 6 : 4.5;
      ctx.beginPath();
      ctx.moveTo(x, y - sz - 1);
      ctx.lineTo(x + sz, y);
      ctx.lineTo(x, y + sz + 1);
      ctx.lineTo(x - sz, y);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });

    // 5. Special Pickups (Drawn Sports Bottle, U-Magnet, Gold Ping Medal, Golden Chest)
    S.pickups.forEach(pk => {
      const x = pk.x - ox, y = pk.y - oy + Math.sin(pk.bob) * 3;
      if (x < -40 || x > vw + 40 || y < -40 || y > vh + 40) return;
      if (pk.kind === 'chest') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath(); ctx.arc(x, y, 28 + Math.sin(pk.bob * 2) * 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.fillRect(x - 16, y - 12, 32, 24); ctx.strokeRect(x - 16, y - 12, 32, 24);
        ctx.fillStyle = '#fde047'; ctx.fillRect(x - 16, y - 3, 32, 5);
        ctx.fillRect(x - 4, y - 6, 8, 10);
      } else if (pk.kind === 'drink') {
        ctx.fillStyle = 'rgba(16,185,129,0.22)'; ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#10b981'; ctx.strokeStyle = '#ecfdf5'; ctx.lineWidth = 1.8;
        ctx.fillRect(x - 6, y - 7, 12, 17); ctx.strokeRect(x - 6, y - 7, 12, 17);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - 4, y - 12, 8, 5);
        ctx.fillStyle = '#ecfdf5'; ctx.fillRect(x - 5, y, 10, 5);
      } else if (pk.kind === 'magnet') {
        ctx.fillStyle = 'rgba(56,189,248,0.24)'; ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(x, y + 1, 7, 0, Math.PI, false); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 7, y + 1); ctx.lineTo(x - 7, y - 7); ctx.moveTo(x + 7, y + 1); ctx.lineTo(x + 7, y - 7); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x - 9.5, y - 9, 5, 4);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(x + 4.5, y - 9, 5, 4);
      } else {
        ctx.fillStyle = 'rgba(245,158,11,0.25)'; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y + 1, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92400e'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('P', x, y + 1.5);
      }
    });

    // 6. Iconic Table Tennis Monsters!
    S.enemies.forEach(e => {
      const x = e.x - ox, y = e.y - oy;
      if (x < -75 || x > vw + 75 || y < -75 || y > vh + 75) return;
      const wob = Math.sin(e.ph) * (e.kind === 'bot' ? 3 : 1.8);
      const fa = Math.atan2(S.p.y - e.y, S.p.x - e.x);
      const flash = e.hitF > 0;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath(); ctx.ellipse(x, y + e.r * 0.88, e.r * 0.92, e.r * 0.34, 0, 0, Math.PI * 2); ctx.fill();

      if (e.kind === 'bot') {
        // 불량 탁구공 (Angry 3-star rogue ping-pong ball)
        ctx.fillStyle = flash ? '#ffffff' : '#f8fafc';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(x, y + wob, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!flash) {
          // Orange seam band
          ctx.strokeStyle = 'rgba(249,115,22,0.7)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, y + wob, e.r - 2, 2.3, 4.1); ctx.stroke();
          // Angry brows & fierce eyes facing player
          const ex = x + Math.cos(fa) * 4, ey = y + wob + Math.sin(fa) * 3;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(ex - 4, ey, 2.4, 0, Math.PI * 2); ctx.arc(ex + 4, ey, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(ex - 7, ey - 4.5); ctx.lineTo(ex - 1.5, ey - 2.2); ctx.moveTo(ex + 7, ey - 4.5); ctx.lineTo(ex + 1.5, ey - 2.2); ctx.stroke();
        }
      } else if (e.kind === 'dart') {
        // 스핀 커브볼 (Blazing orange spin ball with angled fins)
        ctx.save(); ctx.translate(x, y + wob); ctx.rotate(fa);
        ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
        ctx.beginPath(); ctx.moveTo(-e.r - 10, -6); ctx.lineTo(-4, 0); ctx.lineTo(-e.r - 10, 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = flash ? '#ffffff' : '#fb923c';
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!flash) {
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, e.r * 0.55, e.ph, e.ph + 2.5); ctx.stroke();
          ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(5, 0, 2.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (e.kind === 'bumper') {
        // 러버 범퍼 (Armored Red Pimpled Table Tennis Paddle Guardian)
        ctx.save(); ctx.translate(x, y + wob); ctx.rotate(Math.sin(e.ph * 0.6) * 0.14);
        // Handle
        ctx.fillStyle = flash ? '#ffffff' : '#b45309';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.fillRect(-6, e.r * 0.45, 12, 16); ctx.strokeRect(-6, e.r * 0.45, 12, 16);
        // Racket blade
        ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, -2, e.r * 0.96, e.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!flash) {
          // Subtle rubber pimples
          ctx.fillStyle = 'rgba(127, 29, 29, 0.55)';
          for (let gx = -10; gx <= 10; gx += 6.5) for (let gy = -12; gy <= 8; gy += 6.5) {
            ctx.beginPath(); ctx.arc(gx, gy, 1.3, 0, Math.PI * 2); ctx.fill();
          }
          // Glowing angry visor
          ctx.fillStyle = '#0f172a'; ctx.fillRect(-10, -5, 20, 7);
          ctx.fillStyle = '#fef08a'; ctx.fillRect(-7, -3, 5, 3); ctx.fillRect(2, -3, 5, 3);
        }
        ctx.restore();
      } else if (e.kind === 'swarm') {
        // 박쥐 공 (Bat-winged crimson ping-pong ball flying in V formation)
        const dir = Math.atan2(e.vy, e.vx);
        const flap = Math.sin(e.ph * 3.5) * 7;
        ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
        ctx.fillStyle = flash ? '#ffffff' : '#881337';
        ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-12, -16 + flap); ctx.lineTo(6, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(-12, 16 - flap); ctx.lineTo(6, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = flash ? '#ffffff' : '#f43f5e';
        ctx.beginPath(); ctx.arc(0, 0, e.r - 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!flash) { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(4, -3, 2, 0, Math.PI * 2); ctx.arc(4, 3, 2, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      } else if (e.kind === 'elite') {
        // 서브 로봇 대장 (Automatic Ball-Feeder Robot Boss)
        ctx.save(); ctx.translate(x, y + wob);
        if (e.chargeT < 0.7) {
          ctx.strokeStyle = 'rgba(239,68,68,0.65)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, e.r + 12, 0, Math.PI * 2); ctx.stroke();
        }
        // Rotating twin launcher barrels
        ctx.save(); ctx.rotate(fa);
        ctx.fillStyle = '#475569'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.fillRect(6, -18, 28, 9); ctx.strokeRect(6, -18, 28, 9);
        ctx.fillRect(6, 9, 28, 9); ctx.strokeRect(6, 9, 28, 9);
        ctx.restore();
        // Main turret body
        ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, e.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!flash) {
          // Top ball hopper dome filled with orange balls
          ctx.fillStyle = 'rgba(148,163,184,0.35)'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, -10, 18, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fb923c';
          [[-8, -11], [0, -13], [8, -10], [-4, -6], [5, -6]].forEach(([bx, by]) => {
            ctx.beginPath(); ctx.arc(bx, by, 4.2, 0, Math.PI * 2); ctx.fill();
          });
          // Glowing red targeting lens
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(Math.cos(fa) * 11, Math.sin(fa) * 11 + 8, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(Math.cos(fa) * 12, Math.sin(fa) * 12 + 8, 2.8, 0, Math.PI * 2); ctx.fill();
          // Brass crown
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-9, -37); ctx.lineTo(0, -31); ctx.lineTo(9, -37); ctx.lineTo(12, -26); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      } else {
        // 파이널 보스 · 마스터 오토마톤 (Mini Ping-Pong Table Arena Mech!)
        ctx.save(); ctx.translate(x, y + wob);
        if (e.chargeT < 0.7) {
          ctx.strokeStyle = 'rgba(251,191,36,0.75)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, e.r + 16, 0, Math.PI * 2); ctx.stroke();
        }
        // Two orbiting giant racket shield arms
        for (let k = 0; k < 2; k++) {
          const sa = e.ph * 0.65 + k * Math.PI;
          const ax = Math.cos(sa) * (e.r + 18), ay = Math.sin(sa) * (e.r + 18);
          ctx.fillStyle = k === 0 ? '#dc2626' : '#0f172a';
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(ax, ay, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // Table-tennis tabletop mech chassis
        ctx.fillStyle = flash ? '#ffffff' : '#1d4ed8';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
        ctx.fillRect(-38, -26, 76, 52); ctx.strokeRect(-38, -26, 76, 52);
        if (!flash) {
          // Crisp white court lines + miniature net across chassis
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
          ctx.strokeRect(-34, -22, 68, 44);
          ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.stroke();
          ctx.fillStyle = '#0f172a'; ctx.fillRect(-39, -3, 78, 6);
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5; ctx.strokeRect(-39, -3, 78, 6);
          // Menacing glowing LED scoreboard eyes
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-22, -16, 14, 8); ctx.fillRect(8, -16, 14, 8);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-18, -14, 6, 4); ctx.fillRect(12, -14, 6, 4);
          // Grand champion golden crown
          ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-20, -26); ctx.lineTo(-16, -44); ctx.lineTo(-6, -34); ctx.lineTo(0, -48); ctx.lineTo(6, -34); ctx.lineTo(16, -44); ctx.lineTo(20, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
    });

    // 7. Player Avatar (crisp 16-bit transparent pixel sprite with run bounce, tilt & hit flash!)
    const px = S.p.x - ox, py = S.p.y - oy;
    const st = pStats();
    const moving = !!(S.keys.KeyW || S.keys.ArrowUp || S.keys.KeyS || S.keys.ArrowDown || S.keys.KeyA || S.keys.ArrowLeft || S.keys.KeyD || S.keys.ArrowRight || S.joy.active);
    const bounce = moving ? Math.abs(Math.sin(S.time * 12)) * 5 : Math.sin(S.time * 3.8) * 1.4;
    const tilt = moving ? Math.sin(S.time * 12) * 0.09 : 0;
    const sx = moving ? (1 + Math.sin(S.time * 24) * 0.04) : 1;
    const sy = moving ? (1 - Math.sin(S.time * 24) * 0.04) : 1;

    // Subtle magnet ring hint
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(px, py, st.mag, 0, Math.PI * 2); ctx.stroke();

    // Ground contact shadow (shrinks subtly at jump peak)
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(px, py + 23, 18 - bounce * 0.6, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    // Crisp transparent pixel sprite (flipped left/right by movement facing)
    const pack = ASSETS.portraits[S.p.id];
    if (pack) {
      const spr = S.p.hitF > 0 ? pack.flash : pack.img;
      ctx.save();
      ctx.globalAlpha = S.p.inv > 0 && Math.floor(S.p.inv * 20) % 2 ? 0.5 : 1;
      ctx.imageSmoothingEnabled = false;
      ctx.translate(px, py + 23 - bounce);
      ctx.rotate(tilt);
      ctx.scale((S.facingX < -0.15 ? -1 : 1) * sx, sy);
      ctx.drawImage(spr, -34, -72, 68, 73);
      ctx.restore();
    }

    // HP bar directly under player
    const hpPct = Math.max(0, Math.min(1, S.p.hp / S.p.maxHp));
    ctx.fillStyle = 'rgba(8, 13, 22, 0.85)';
    ctx.fillRect(px - 22, py + 28, 44, 6);
    ctx.fillStyle = hpPct > 0.55 ? '#10b981' : hpPct > 0.28 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(px - 21, py + 29, 42 * hpPct, 4);

    // 8. Orbital Rackets (alternating red/black carbon blades!)
    if (S.weapons.orbit) {
      const w = S.weapons.orbit;
      const count = w.evo ? 5 : Math.min(4, 1 + Math.ceil(w.lv * 0.65));
      const rad = (w.evo ? 108 : 84 + w.lv * 6) * st.area;
      for (let k = 0; k < count; k++) {
        const a = S.orbitAng + (Math.PI * 2 * k) / count;
        const rx = px + Math.cos(a) * rad, ry = py + Math.sin(a) * rad;
        // Orbit energy trail arc
        ctx.strokeStyle = w.evo ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.4)';
        ctx.lineWidth = w.evo ? 5 : 3;
        ctx.beginPath(); ctx.arc(px, py, rad, a - 0.5, a); ctx.stroke();

        ctx.save(); ctx.translate(rx, ry); ctx.rotate(a + Math.PI * 0.5);
        ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
        ctx.fillRect(-3.5, 9, 7, 14); ctx.strokeRect(-3.5, 9, 7, 14);
        ctx.fillStyle = w.evo ? '#fbbf24' : (k % 2 === 0 ? '#dc2626' : '#1e293b');
        ctx.strokeStyle = w.evo ? '#fef3c7' : '#f8fafc'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, w.evo ? 16 : 12, w.evo ? 18 : 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }

    // 9. Spin Server Drone(s) (matching w_drone.jpg concept art!)
    if (S.weapons.drone) {
      const count = S.weapons.drone.evo ? 2 : 1;
      for (let d = 0; d < count; d++) {
        const da = S.droneAng + d * Math.PI;
        const dx = px + Math.cos(da) * 62, dy = py + Math.sin(da) * 62;
        ctx.fillStyle = S.weapons.drone.evo ? '#fbbf24' : '#334155';
        ctx.strokeStyle = S.weapons.drone.evo ? '#fef08a' : '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dx, dy, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Tiny white ball hopper on top
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(dx - 8, dy - 15, 16, 7);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath(); ctx.arc(dx - 3, dy - 12, 2.5, 0, Math.PI * 2); ctx.arc(dx + 3, dy - 12, 2.5, 0, Math.PI * 2); ctx.fill();
        // Glowing sky-blue eye
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(dx, dy + 2, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 10. Slash Arcs
    S.slashes.forEach(s => {
      const a = Math.max(0, s.t / s.mt);
      ctx.save();
      ctx.translate(s.x - ox, s.y - oy);
      ctx.rotate(s.ang);
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = s.col;
      ctx.lineWidth = (s.evo ? 22 : 14) * a;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, s.reach * (0.94 + (1 - a) * 0.08), -s.arc / 2, s.arc / 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * a;
      ctx.stroke();
      ctx.restore();
    });

    // 11. Projectiles (glowing ping-pong balls with trails!)
    S.projs.forEach(pr => {
      const x = pr.x - ox, y = pr.y - oy;
      if (x < -30 || x > vw + 30 || y < -30 || y > vh + 30) return;
      ctx.strokeStyle = pr.col;
      ctx.lineWidth = pr.r * 1.1;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - pr.vx * 0.032, y - pr.vy * 0.032); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pr.col;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, pr.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // 12. Particles
    S.parts.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.t / p.mt);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x - ox, p.y - oy, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 13. Floating damage numbers
    S.floats.forEach(f => {
      ctx.globalAlpha = Math.min(1, f.t * 2.4);
      ctx.font = f.big ? '800 17px system-ui' : '700 13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(f.txt, f.x - ox + 1, f.y - oy + 1);
      ctx.fillStyle = f.col;
      ctx.fillText(f.txt, f.x - ox, f.y - oy);
    });
    ctx.globalAlpha = 1;

    // 14. Subtle arena overhead spotlight vignette
    const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.25, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
    vg.addColorStop(0, 'rgba(255,255,255,0)');
    vg.addColorStop(1, 'rgba(5, 9, 18, 0.56)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, vw, vh);
  }

  // ---- HUD & Modals ----
  function syncStaticLabels() {
    if ($('vsPauseBtn')) $('vsPauseBtn').textContent = T('일시정지');
    if ($('vsQuitBtn')) $('vsQuitBtn').textContent = T('나가기');
    if ($('vsHint')) $('vsHint').textContent = T('이동 WASD / 방향키 · 자동 공격 · 일시정지 Esc');
  }
  function renderHUD() {
    if (!$('vsTime')) return;
    $('vsTime').textContent = fmtTime(S.time);
    $('vsLv').innerHTML = `Lv <b>${S.lvl}</b>`;
    $('vsKills').innerHTML = `${T('처치')} <b>${S.kills}</b>`;
    const pct = Math.min(100, (S.xp / S.xpNext) * 100);
    $('vsExpFill').style.width = pct + '%';
    const rem = Math.max(0, TARGET_TIME - S.time);
    $('vsGoal').innerHTML = S.finalSpawned ? `${T('보스')} <b>${T('결전')}</b>` : `${T('목표')} <b>${fmtTime(rem)}</b>`;
  }

  function renderLoadout() {
    const el = $('vsLoadout'); if (!el) return;
    const wHtml = Object.keys(S.weapons).map(id => {
      const w = S.weapons[id], def = WEAPONS[id];
      const lbl = T(w.evo ? def.evoName : def.name);
      return `<div class="vs-slot${w.evo ? ' evo' : ''}" title="${lbl}"><img src="${def.img}" alt="${lbl}"><small>${w.evo ? '★' : w.lv}</small></div>`;
    }).join('');
    const pHtml = Object.keys(S.passives).map(id => {
      const def = PASSIVES[id];
      return `<div class="vs-slot pass" title="${T(def.name)}">${def.svg}<small>${S.passives[id]}</small></div>`;
    }).join('');
    el.innerHTML = `<div class="vs-slot-row">${wHtml}</div>${pHtml ? `<div class="vs-slot-row">${pHtml}</div>` : ''}`;
  }

  function openLobby() {
    S.phase = 'lobby';
    syncStaticLabels();
    renderHUD();
    $('vsLvlModal').hidden = true;
    $('vsSubModal').hidden = true;
    $('vsBossBar').hidden = true;
    const el = $('vsLobby');
    el.hidden = false;
    el.innerHTML = `
      <div class="vs-lobby-wrap">
        <div class="vs-lobby-bg"></div>
        <div class="vs-lobby-scrim"></div>
        <div class="vs-lobby-in">
          <div class="vs-lobby-head">
            <div>
              <div class="vs-lobby-kicker">${T('탁구 아레나 · 뱀파이어 서바이벌 모드')}</div>
              <h2>${T('테이블 서바이벌')}</h2>
              <p>${T('몰려드는 탁구 로봇을 자동 무기로 쓸어버리고 보석을 모아 무기를 진화시키세요. 5분 뒤 출현하는 최종 보스를 처치하면 클리어합니다.')}</p>
            </div>
            <div class="vs-record-line">${T('최고')} <b>${REC.games ? fmtTime(REC.bestTime) : '--:--'}</b> · ${T('최다')} <b>${fmtKills(REC.bestKills)}</b> · ${T('클리어')} <b>${fmtWins(REC.wins)}</b></div>
          </div>
          <div class="vs-char-grid">
            ${CHARS.map(c => `
              <button type="button" class="vs-char-card${c.id === S.selChar ? ' sel' : ''}" data-c="${c.id}">
                <div class="vs-char-img vs-px-stage" style="background:${c.cardBg}">
                  <div class="vs-px-floor"></div>
                  <img class="vs-px-spr" src="${c.img}" alt="${T(c.name)}">
                </div>
                <div class="vs-char-body">
                  <div class="vs-char-name">${T(c.name)}</div>
                  <div class="vs-char-sub">${T(c.role)}</div>
                  <div class="vs-char-desc">${T(c.desc)}</div>
                  <div class="vs-char-wbar"><img src="${WEAPONS[c.startW].img}" alt="${T(WEAPONS[c.startW].name)}"><span>${T('시작 무기')} · ${T(WEAPONS[c.startW].name)}</span></div>
                </div>
              </button>
            `).join('')}
          </div>
          <div class="vs-lobby-foot">
            <div class="vs-record-line">${T('WASD / 방향키 · 모바일 터치 조이스틱 · 레벨업 1/2/3')}</div>
            <div class="vs-btn-row">
              <button type="button" class="vs-btn-ghost" id="vsLobbyQuit">${T('닫기')}</button>
              <button type="button" class="vs-cta" id="vsStartBtn">${T('출격하기')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
    el.querySelectorAll('.vs-char-card').forEach(b => b.onclick = () => {
      S.selChar = b.dataset.c;
      el.querySelectorAll('.vs-char-card').forEach(x => x.classList.toggle('sel', x.dataset.c === S.selChar));
      sfx('gem');
    });
    $('vsStartBtn').onclick = startMatch;
    $('vsLobbyQuit').onclick = close;
  }

  function togglePause() {
    if (S.phase === 'play') {
      S.phase = 'pause';
      const m = $('vsSubModal'); m.hidden = false;
      m.innerHTML = `
        <div class="vs-sum-box">
          <div class="vs-sum-kicker">PAUSED</div>
          <h3>${T('일시정지')}</h3>
          <p class="vs-sum-sub">${T('진행 시간')} ${fmtTime(S.time)} · Lv ${S.lvl} · ${T('처치')} ${fmtUnits(S.kills)}</p>
          <div class="vs-sum-acts">
            <button type="button" class="vs-cta" id="vsResumeBtn">${T('계속하기')}</button>
            <button type="button" class="vs-btn-ghost" id="vsRestartBtn">${T('다시 시작')}</button>
            <button type="button" class="vs-btn-ghost" id="vsExitPause">${T('나가기')}</button>
          </div>
        </div>
      `;
      $('vsResumeBtn').onclick = () => { m.hidden = true; S.phase = 'play'; };
      $('vsRestartBtn').onclick = () => { m.hidden = true; startMatch(); };
      $('vsExitPause').onclick = close;
    } else if (S.phase === 'pause') {
      $('vsSubModal').hidden = true;
      S.phase = 'play';
    }
  }

  function finishMatch(win) {
    S.phase = 'over';
    $('vsLvlModal').hidden = true;
    $('vsBossBar').hidden = true;
    REC.games++;
    if (win) REC.wins++;
    if (S.time > REC.bestTime) REC.bestTime = Math.floor(S.time);
    if (S.kills > REC.bestKills) REC.bestKills = S.kills;
    REC.kills += S.kills;

    const today = new Date().toDateString();
    if (REC.day !== today) { REC.day = today; REC.got = 0; }
    const rawPay = (win ? 140 : 12) + Math.floor(S.time / 12) * 4 + Math.floor(S.kills / 10) * 3 + S.bossKills * 18 + S.bonusPing;
    const capped = Math.min(rawPay, 220);
    const pay = typeof dayTake === 'function' ? dayTake('mode', capped) : Math.max(0, Math.min(capped, 200 - REC.got));
    REC.got += pay;
    recSave();
    try {
      if (typeof walInit === 'function' && typeof W !== 'undefined') {
        walInit(); W.bal += pay; walSave();
        if (pay > 0 && typeof wsOp === 'function') wsOp('earn', { p_reason: 'bsrv', p_amt: pay });
        if (typeof pingUI === 'function') pingUI();
      }
    } catch (e) {}
    sfx(win ? 'win' : 'lose');

    const m = $('vsSubModal');
    m.hidden = false;
    m.innerHTML = `
      <div class="vs-sum-box${win ? ' win' : ''}">
        <div class="vs-sum-kicker">${win ? 'ARENA CLEARED' : 'GAME OVER'}</div>
        <h3>${T(win ? '아레나 클리어!' : '쓰러졌습니다')}</h3>
        <div class="vs-stats-grid">
          <div class="vs-stat"><span>${T('생존 시간')}</span><b>${fmtTime(S.time)}</b></div>
          <div class="vs-stat"><span>${T('달성 레벨')}</span><b>Lv ${S.lvl}</b></div>
          <div class="vs-stat"><span>${T('처치 수')}</span><b>${fmtUnits(S.kills)}</b></div>
          <div class="vs-stat"><span>${T('누적 피해')}</span><b>${S.dmgDealt.toLocaleString()}</b></div>
        </div>
        ${pay > 0 ? `<div class="vs-pay">+${pay} ${T('핑 획득')}</div>` : ''}
        <div class="vs-sum-acts">
          <button type="button" class="vs-cta" id="vsRetryBtn">${T('다시 출격')}</button>
          <button type="button" class="vs-btn-ghost" id="vsLobbyBackBtn">${T('캐릭터 선택')}</button>
          <button type="button" class="vs-btn-ghost" id="vsExitEndBtn">${T('나가기')}</button>
        </div>
      </div>
    `;
    $('vsRetryBtn').onclick = () => { m.hidden = true; startMatch(); };
    $('vsLobbyBackBtn').onclick = () => { m.hidden = true; openLobby(); };
    $('vsExitEndBtn').onclick = close;
  }

  // ---- Input Handling (isolated from underlying 3D game!) ----
  function onKeyDown(e) {
    if (!S.open || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    S.keys[e.code] = true;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (S.phase === 'lobby' || S.phase === 'over') close();
      else if (S.phase === 'play' || S.phase === 'pause') togglePause();
      return;
    }
    if (S.phase === 'levelup') {
      if (e.key === '1' || e.key === '2' || e.key === '3') { e.preventDefault(); pickLevelChoice(+e.key - 1); }
      return;
    }
    if (S.phase === 'chest' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault(); $('vsChestOk') && $('vsChestOk').click();
      return;
    }
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  }
  function onKeyUp(e) {
    if (!S.open) return;
    delete S.keys[e.code];
  }

  function onTouchStart(e) {
    if (S.phase !== 'play' || S.joy.active) return;
    const t = e.changedTouches[0];
    S.joy = { active: true, id: t.identifier, ox: t.clientX, oy: t.clientY, dx: 0, dy: 0 };
    const j = $('vsJoy'); j.hidden = false; j.style.left = t.clientX + 'px'; j.style.top = t.clientY + 'px';
    $('vsJoyKnob').style.transform = 'translate(0,0)';
  }
  function onTouchMove(e) {
    if (!S.joy.active) return;
    for (const t of e.changedTouches) {
      if (t.identifier === S.joy.id) {
        e.preventDefault();
        const max = 42;
        let dx = t.clientX - S.joy.ox, dy = t.clientY - S.joy.oy;
        const d = Math.hypot(dx, dy);
        if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
        S.joy.dx = dx / max; S.joy.dy = dy / max;
        $('vsJoyKnob').style.transform = `translate(${dx}px, ${dy}px)`;
        break;
      }
    }
  }
  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === S.joy.id) {
        S.joy.active = false; S.joy.dx = 0; S.joy.dy = 0;
        $('vsJoy').hidden = true;
        break;
      }
    }
  }

  // ---- Main Loop ----
  function tick(ts) {
    if (!S.open) return;
    if (!S.lastT) S.lastT = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - S.lastT) / 1000));
    S.lastT = ts;
    if (S.phase === 'play') update(dt);
    render();
    S.raf = requestAnimationFrame(tick);
  }

  function open() {
    ensureDOM();
    if (typeof window.__dismissOverlays === 'function') try { window.__dismissOverlays(); } catch (e) {}
    if (typeof abortVS === 'function') try { abortVS(); } catch (e) {}
    if (typeof pauseClock === 'function') try { pauseClock(); } catch (e) {}
    S.open = true;
    root.hidden = false;
    S.lastT = 0;
    resizeCanvas();
    openLobby();
    cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(tick);
  }

  function close() {
    S.open = false;
    S.keys = {};
    S.joy.active = false;
    cancelAnimationFrame(S.raf);
    if (root) root.hidden = true;
    if (typeof resumeClock === 'function') try { resumeClock(); } catch (e) {}
  }

  window.bsGame = {
    open,
    close,
    phase: () => (S.open && S.phase !== 'lobby' ? S.phase : ''),   // for the music in index.html
    run: () => S.runNo || 0,
    best: () => (REC.games ? `${T('최고')} ${fmtTime(REC.bestTime)} · ${fmtKills(REC.bestKills)}` : T('첫 도전')),
    stats: () => ({ ...REC })
  };
})();
