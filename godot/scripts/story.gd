class_name Story
## The web game's story ladder: the same eighteen opponents, tips and target scores, in the same order.

const STAGES := [
	{"id": "beg1", "kit": "c-tee-gray", "shorts": "#1f2638", "trim": "#7a808a", "venue": "shabby", "body": "uncle", "hair": "", "target": 7, "serves": ["std"], "play": {"cut": 0.1},
		"ko": ["왕초보", "탁구장 첫날", "동네 탁구장 아저씨", "동네 아저씨", "서브는 길고 단순하게만 넣어요. 회전을 자주 잘못 읽어서 찬스볼을 많이 줘요."],
		"en": ["Beginner", "First Day at the Club", "Neighbourhood Uncle", "NEIGHBOURHOOD UNCLE", "Long, simple serves. Often misreads spin and gives you chance balls."]},
	{"id": "beg2", "kit": "c-floral", "shorts": "#3a3f55", "trim": "#b29ad6", "venue": "outdoor", "body": "granny", "hair": "", "target": 7, "serves": ["chopdown", "pend"], "play": {"cut": 0.75, "attack": 0.05, "slip": -0.02},
		"ko": ["왕초보", "공원 탁구장 터줏대감", "공원 탁구장 할머니", "공원 할머니", "무엇이든 커트로 낮게 깎아 넘겨요. 실수는 적지만 먼저 공격하지 않으니, 커트 대결에서 먼저 드라이브를 거세요."],
		"en": ["Beginner", "Queen of the Park", "Park Table Granny", "PARK TABLE GRANNY", "Pushes everything back low. Few mistakes, but never attacks first: be the one to drive."]},
	{"id": "b6a", "kit": "c-shirt", "shorts": "#23262e", "trim": "#e9edf3", "venue": "hall", "body": "office", "hair": "", "target": 11, "serves": ["std", "pend"], "play": {"attack": 0.55, "slip": 0.03, "pace": 0.94},
		"ko": ["아마추어 6부", "퇴근길 동호인", "퇴근길 직장인", "퇴근길 직장인", "드라이브를 있는 힘껏 휘둘러요. 들어오면 빠르고 묵직하지만, 절반은 끝줄을 넘어가요."],
		"en": ["Division 6", "After-Work Regular", "Office Worker", "OFFICE WORKER", "Swings drives with full force. Fast when they land, but half of them go long."]},
	{"id": "b6b", "kit": "c-tee-black", "shorts": "#2b3550", "trim": "#2a2b31", "venue": "hall", "body": "student", "hair": "", "target": 11, "serves": ["tomahawk", "rtomahawk", "hook", "pend", "bhserve", "chopdown"], "play": {"press": 1.35, "knuckle": 0.3},
		"ko": ["아마추어 6부", "서브만 300시간", "유튜브로 배운 대학생", "유튜브 대학생", "서브 동작이 매번 달라요. 서브만큼은 상급자지만, 랠리가 세 번만 넘어가도 흔들려요."],
		"en": ["Division 6", "300 Hours of Serves", "Video-Taught Student", "VIDEO-TAUGHT STUDENT", "A different serve every time. Shaky once the rally passes three balls."]},
	{"id": "b5a", "kit": "c-polo-teal", "shorts": "#1d2430", "trim": "#ffffff", "venue": "hall", "body": "secretary", "hair": "", "target": 11, "serves": ["std", "bhserve"], "play": {"cut": 0.05, "pace": 0.94},
		"ko": ["아마추어 5부", "동호회 총무님", "펜홀더 총무님", "총무님", "중국식 펜홀더에 앞면은 숏핌플이에요. 탁구대에 바짝 붙어 회전 없이 납작하고 빠르게 때려요."],
		"en": ["Division 5", "The Club Secretary", "Penhold Secretary", "PENHOLD SECRETARY", "Stays close to the table and hits flat and fast with little spin."]},
	{"id": "b5b", "kit": "c-polo-wine", "shorts": "#1c1c22", "trim": "#e8d9b0", "venue": "hall", "body": "boss", "left": true, "hair": "", "target": 11, "serves": ["pend", "rpend"], "play": {"corner": 0.6},
		"ko": ["아마추어 5부", "왼손 횡회전 마술사", "왼손잡이 사장님", "왼손 사장님", "왼손잡이라 공이 반대로 휘어 와요. 횡회전 서브와 옆으로 휘는 드라이브가 특기예요."],
		"en": ["Division 5", "Sidespin Magician", "Left-Handed Boss", "LEFT-HANDED BOSS", "Sidespin serves and hooked drives are the speciality."]},
	{"id": "b4a", "kit": "c-polo-green", "shorts": "#1c1f22", "trim": "#f1f1ea", "venue": "hall", "body": "office", "hair": "#6a6662", "target": 11, "serves": ["bhserve", "chopdown"], "play": {"cut": 0.85, "attack": 0.12, "slip": -0.02},
		"ko": ["아마추어 4부", "수비의 달인", "롱핌플 수비 사장님", "롱핌플 사장님", "백핸드 롱핌플로 모든 공을 커트로 깎아 넘겨요. 무회전 공에 주의하세요."],
		"en": ["Division 4", "Master of Defence", "Long-Pips Defender", "LONG-PIPS DEFENDER", "Chops everything back. Watch out for balls without spin."]},
	{"id": "b4b", "kit": "c-track-old", "shorts": "#2b2622", "trim": "#7b4a2a", "venue": "hall", "body": "grandpa", "hair": "", "target": 11, "serves": ["std", "hook"], "play": {"attack": 0.75},
		"ko": ["아마추어 4부", "일본식 펜홀더 원로", "펜홀더 고수 할아버지", "펜홀더 고수", "백핸드는 거의 안 쓰고 어떤 공이든 몸을 돌려 포핸드로 때려요. 백핸드 쪽 깊숙이 찌른 뒤 포핸드 쪽으로 빼세요."],
		"en": ["Division 4", "Penhold Veteran", "Penhold Grandmaster", "PENHOLD GRANDMASTER", "Hits nearly everything with the forehand. Pin the backhand, then go wide."]},
	{"id": "b3a", "kit": "club-orange", "shorts": "#1d2a44", "trim": "#1d2a44", "venue": "hall", "body": "kai", "hair": "", "target": 11, "serves": ["pend", "hook"], "play": {"knuckle": 0.55, "attack": 0.7},
		"ko": ["아마추어 3부", "구청장배 우승자", "구청장배 우승자", "구청장배", "짧은 너클 서브 뒤에 3구째 공격이 특기예요. 리시브가 뜨면 바로 맞아요."],
		"en": ["Division 3", "District Champion", "District Champion", "DISTRICT CHAMPION", "Short no-spin serve, then attack. A high return gets punished."]},
	{"id": "b3b", "kit": "club-purple", "shorts": "#2a1b4a", "trim": "#f2d14c", "venue": "hall", "body": "loop", "hair": "", "target": 11, "serves": ["pend", "tomahawk"], "play": {"spin": 1.25, "pace": 1.03},
		"ko": ["아마추어 3부", "회전 장인", "루프 드라이브 장인", "루프 장인", "느리지만 회전이 잔뜩 걸린 드라이브를 걸어요. 판정이 좁아지니 타이밍을 더 정확히 맞추세요."],
		"en": ["Division 3", "Spin Craftsman", "Loop Specialist", "LOOP SPECIALIST", "Slow drives with huge spin. Your timing has to be cleaner."]},
	{"id": "b2a", "kit": "c-track-coach", "shorts": "#1b2238", "trim": "#ffffff", "venue": "hall", "body": "coach", "hair": "", "target": 11, "serves": ["hook", "rpend"], "play": {"corner": 0.9},
		"ko": ["아마추어 2부", "선수 출신 코치", "선수 출신 코치님", "선수 출신 코치", "코스와 길이를 정교하게 바꿔요. 한 자리에서 기다리면 안 돼요."],
		"en": ["Division 2", "Former Pro Coach", "The Coach", "THE COACH", "Changes direction and length precisely. Do not wait in one place."]},
	{"id": "b2b", "kit": "school-red", "shorts": "#14161c", "trim": "#ffffff", "venue": "hall", "body": "ace", "hair": "", "target": 11, "serves": ["kicker", "pend"], "play": {"pace": 0.92},
		"ko": ["아마추어 2부", "속공 유망주", "체고 탁구부 에이스", "체고 에이스", "공이 튀어 오르자마자 쳐서 템포가 아주 빨라요. 짧은 공은 치키타로 먼저 공격해요."],
		"en": ["Division 2", "Fast-Attack Prospect", "High-School Ace", "HIGH-SCHOOL ACE", "Hits right off the bounce, so the tempo is very quick."]},
	{"id": "b1a", "kit": "pattern-bg", "shorts": "#12305f", "trim": "#17a35a", "venue": "hall", "body": "pro", "hair": "#3a2416", "target": 11, "serves": ["pend", "rpend", "hook"], "play": {},
		"ko": ["아마추어 1부", "오픈 대회 단골", "오픈 대회 단골 강자", "오픈 강자", "생활체육 최강자예요. 약점이 거의 없고 회전 읽기가 정확해요."],
		"en": ["Division 1", "Open Tournament Regular", "Open Regular", "OPEN REGULAR", "Almost no weakness, and reads spin well."]},
	{"id": "b1b", "kit": "cobalt", "shorts": "#14234d", "trim": "#14234d", "venue": "hall", "body": "kai", "hair": "#17120f", "target": 11, "serves": ["chopdown", "rtomahawk"], "play": {"cut": 0.7, "attack": 0.65},
		"ko": ["아마추어 1부", "현대식 수비수", "커트 수비 1부", "커트 수비 1부", "물러나서 깎다가 찬스가 오면 곧바로 반격해요. 커트만 기다리다가는 역공을 맞아요."],
		"en": ["Division 1", "Modern Defender", "Chopping Defender", "CHOPPING DEFENDER", "Chops from far away, then counters at once when a chance comes."]},
	{"id": "semi1", "kit": "corp-navy", "shorts": "#0d1f3d", "trim": "#3fc1ff", "venue": "arena", "body": "jun", "hair": "#4a2c1a", "target": 11, "serves": ["pend", "hook"], "play": {},
		"ko": ["세미프로", "실업팀 유망주", "실업팀 2군 유망주", "실업팀 유망주", "선수 레벨의 첫 관문이에요. 실수가 확 줄어요."],
		"en": ["Semi-pro", "Corporate Team Prospect", "Reserve Prospect", "RESERVE PROSPECT", "The first real player on the ladder. Mistakes become rare."]},
	{"id": "semi2", "kit": "univ-crimson", "shorts": "#0b2a22", "trim": "#e8c35a", "venue": "arena", "body": "kai", "hair": "#120e0c", "target": 11, "serves": ["bhserve", "pend"], "play": {},
		"ko": ["세미프로", "백핸드 장인", "대학 선발 에이스", "대학 선발 에이스", "백핸드로 탁구대 거의 전부를 막아요. 포핸드는 오른쪽 끝 공에서만 쓰고, 짧은 공은 거의 다 치키타로 받아요."],
		"en": ["Semi-pro", "Backhand Craftsman", "University Ace", "UNIVERSITY ACE", "Covers nearly the whole table with the backhand and flicks short balls."]},
	{"id": "pro1", "kit": "river", "shorts": "#2a1b5c", "trim": "#2a1b5c", "venue": "champ", "body": "pro", "hair": "", "target": 11, "serves": ["pend", "rpend", "hook"], "play": {"corner": 1.0},
		"ko": ["프로", "프로리그 주전", "프로리그 주전 선수", "프로 주전", "코너와 길이를 집요하게 찔러요."],
		"en": ["Pro", "League Regular", "League Regular", "LEAGUE REGULAR", "Keeps probing the corners and the depth."]},
	{"id": "pro2", "kit": "navy-lines", "shorts": "#16224a", "trim": "#e23a33", "venue": "champ", "body": "kai", "hair": "", "target": 11, "serves": ["pend", "rpend", "hook", "tomahawk"], "play": {"cut": 0.22, "knuckle": 0.25},
		"ko": ["프로", "변칙 에이스", "프로리그 득점왕", "프로 득점왕", "하프롱 서브와 찹 블록으로 박자를 빼앗아요. 프로 무대의 마지막 상대예요."],
		"en": ["Pro", "Unorthodox Ace", "League Top Scorer", "LEAGUE TOP SCORER", "Steals your rhythm with half-long serves and chop blocks. The last opponent."]},
]


static func skill(i: int) -> Dictionary:      # the climb from first day to pro, before the opponent's own habits
	var L := Rally.LEVELS
	var x := i / 17.0 * 2.25
	var k := mini(int(x), 1)
	var r := {}
	for n: String in L[0]:
		if n == "win":
			r.win = [lerpf(L[k].win[0], L[k + 1].win[0], x - k), lerpf(L[k].win[1], L[k + 1].win[1], x - k)]
		else:
			r[n] = lerpf(L[k][n], L[k + 1][n], x - k)
	r.slip = maxf(0.02, r.slip)
	var p: Dictionary = STAGES[i].play
	for n: String in p:
		if n == "slip":
			r.slip = maxf(0.02, r.slip + p.slip)
		elif n == "pace" or n == "press":
			r[n] *= p[n]
		else:
			r[n] = p[n]
	r["serves"] = STAGES[i].serves
	return r
