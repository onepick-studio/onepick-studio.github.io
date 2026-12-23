// 3구 당구 계산 시스템 자료 (3구당구_계산시스템.md 내용을 옮김)
window.SYS = [
// ---------- 파이브앤하프 ----------
{id:"fh", name:"파이브앤하프 (회전 기준)", fam:["파이브앤하프","옆돌리기/하꾸·제각","뒤돌리기/우라"], path:"3뱅크, 옆돌리기, 바깥돌리기(뒤돌리기) 등 여러 샷. 긴 쿠션 출발 → 짧은 쿠션(1쿠션) → 반대쪽 긴 쿠션",
 num:"기준 출발 50. 장쿠션 출발(수구 50 이하)은 1칸에 5씩, 단쿠션 출발(50 이상)은 1칸에 10씩, 70 이상은 반 칸에 10씩. 1쿠션은 프레임 포인트, 3쿠션은 레일 포인트로 읽음.",
 formula:"1쿠션수 = 수구수 − 3쿠션수", ex:"수구 50, 도착 20 → 50 − 20 = 30. 50 − 40 = 10, 50 − 0 = 50.",
 spin:"기본 당점: 양빵당구는 1시 30분 3팁, himusic은 50 출발 기준 2시 반 3팁(테이블에 따라 1시 반~2시 반). 자료마다 다름.", thick:"자료에 특정 두께 지정 없음",
 limits:"50 출발에서 1쿠션 40까지가 45도이며, 45도를 넘으면 당점을 바꿈. 출발 위치에 따라 보정값 필요(4쿠션 이상일 때). 3쿠션 35~45 구간은 +3 보정.",
 src:"himusic 파이브앤하프 3탄 / 양빵당구 45·46",
 calc:{type:"fh", inputs:[["cue","수구수",50],["arr","3쿠션수(도착)",20]], out:"1쿠션수"},
 tip:{h:1.5, tips:3, text:"1시 30분 3팁 (양빵당구) · himusic은 2시 반 3팁"}, th:null, simplicity:5, kind:"fh"},

{id:"fhcorr", name:"파이브앤하프 보정값", fam:["파이브앤하프"], path:"파이브앤하프를 4쿠션 이상으로 진행할 때",
 num:"파이브앤하프와 같음", formula:"1쿠션수 = 수구수 − 3쿠션수 + 보정값", ex:"수구 60, 도착 20 → 40 + 2.5 = 42.5. 수구 90, 도착 30 → 60 + 10 = 70.",
 spin:"파이브앤하프 기본 당점", thick:"자료에 특정 두께 지정 없음",
 limits:"보정값: 30 −5, 40 −2.5, 50 0, 60 +2.5, 70 +5, 80 +7.5, 90 +10. 2적구가 3쿠션 근처면 쓰지 않음. 2적구가 가운데면 절반만. 수구 27.5 이하는 35½ 시스템 권장.",
 src:"양빵당구 48 / himusic 보정값", calc:{type:"fhcorr", inputs:[["cue","수구수",60],["arr","3쿠션수(도착)",20]], out:"1쿠션수"},
 tip:{h:2, tips:3, text:"파이브앤하프 기본 당점"}, th:null, simplicity:3, kind:"fh"},

{id:"fhnospin", name:"무회전 파이브앤하프 (2탄)", fam:["파이브앤하프","무회전"], path:"무회전으로 치는 파이브앤하프 경로",
 num:"무회전 1탄은 코너를 80으로 둠(5포인트를 치면 절반: 80→40, 60→30, 40→20)", formula:"1쿠션수 = (수구수 − 3쿠션수) ÷ 2", ex:"(80 − 20) ÷ 2 = 30",
 spin:"무회전. 중단 또는 12시 1~2팁, 부드러운 팔로우", thick:"자료에 특정 두께 지정 없음",
 limits:"무회전이어도 실제 반사각은 입사각보다 약 1/15 커짐.", src:"himusic 파이브앤하프 1탄·2탄",
 calc:{type:"fhnospin", inputs:[["cue","수구수",80],["arr","3쿠션수(도착)",20]], out:"1쿠션수"},
 tip:{h:12, tips:1.5, text:"12시 1~2팁 무회전"}, th:null, simplicity:4, kind:"fh"},

{id:"fhcorner", name:"파이브앤하프 코너각 보정", fam:["파이브앤하프","코너"], path:"4쿠션 코너로 보내기",
 num:"50 출발이면 3쿠션 20을 지나 4쿠션 코너", formula:"45 이하 출발: 1쿠션수 = 수구수 − 20 − 보정값 / 60 이상 출발: 1쿠션수 = 수구수 − 20 + 보정값",
 ex:"40 − 20 − 3 = 17, 30 − 20 − 5 = 5, 60 − 20 + 2.5 = 42.5, 80 − 20 + 7.5 = 67.5",
 spin:"1시 30분 3팁 (2팁)", thick:"자료에 특정 두께 지정 없음", limits:"4쿠션 이상에만 적용. 27.5 이하는 35½ 권장.",
 src:"양빵당구 49·50", calc:{type:"fhcorner", inputs:[["cue","수구 출발값",40]], out:"1쿠션수"},
 tip:{h:1.5, tips:3, text:"1시 30분 3팁"}, th:null, simplicity:3, kind:"fh"},

{id:"fh4tip", name:"4팁 파이브앤하프", fam:["파이브앤하프"], path:"파이브앤하프 경로를 최대 회전으로 길게 보내기",
 num:"파이브앤하프와 같음", formula:"4팁 3쿠션수 = 5½ 3쿠션수 + 5 (수구 27.5 이하는 +7.5)", ex:"40 − 20 = 20 → 4팁이면 25",
 spin:"최대 회전 4팁 (4시 3팁), 2 rail speed", thick:"자료에 특정 두께 지정 없음", limits:"수구 30~50에서 +5.",
 src:"양빵당구 55", calc:{type:"fh4tip", inputs:[["cue","수구수",40],["aim","1쿠션수",20]], out:"4팁 3쿠션수"},
 tip:{h:4, tips:3, text:"4시 3팁 (최대 회전)"}, th:null, simplicity:3, kind:"fh"},

{id:"fhminus10", name:"파이브앤하프 비껴치기 마이너스 10", fam:["파이브앤하프","비껴치기"], path:"비껴치기",
 num:"파이브앤하프와 같음", formula:"3쿠션수 = 수구수 − 1쿠션수 − 10", ex:"50 − 20 − 10 = 20",
 spin:"3시 또는 9시 3팁", thick:"3/8 또는 1/3", limits:"1적구가 레일에서 공 반 개~1개 떨어졌을 때.",
 src:"himusic 파이브앤하프 4탄", calc:{type:"fhminus10", inputs:[["cue","수구수",50],["aim","1쿠션수",20]], out:"3쿠션수"},
 tip:{h:3, tips:3, text:"3시 3팁"}, th:3, simplicity:4, kind:"fh"},

{id:"fhdjd", name:"파이브앤하프 단장단 비껴치기 (5탄)", fam:["파이브앤하프","비껴치기"], path:"단장단 비껴치기",
 num:"단쿠션 출발은 절반 값", formula:"1쿠션값 = 수구수 − 도착값", ex:"40 − 35 = 5, 40 − 10 = 30",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"단쿠션 출발", src:"himusic 파이브앤하프 5탄",
 calc:{type:"sub", inputs:[["cue","수구수",40],["arr","도착값",35]], out:"1쿠션값"}, tip:null, th:null, simplicity:4},

{id:"fhplus", name:"파이브앤하프 더하기 (장장단 더블쿠션)", fam:["파이브앤하프","더블쿠션"], path:"장장단 더블쿠션",
 num:"도착 기준값: 장축 출발 5·10·15, 단축 출발 10·20·30", formula:"1쿠션수 = 수구수 + 도착 기준값", ex:"45 + 5 = 50",
 spin:"2시 3팁", thick:"자료에 특정 두께 지정 없음", limits:"장장단 더블쿠션", src:"himusic 파이브앤하프 더하기",
 calc:{type:"add", inputs:[["cue","수구수",45],["arr","도착 기준값",5]], out:"1쿠션수"}, tip:{h:2,tips:3,text:"2시 3팁"}, th:null, simplicity:4},

{id:"fhslope", name:"파이브슬로프", fam:["파이브앤하프"], path:"파이브앤하프에 기울기를 더한 방법",
 num:"파이브앤하프와 같음", formula:"1적구와 일직선이면 +10, 기울기 1마다 +5", ex:"자료의 기울기별 보정",
 spin:"기준 당점 10시 2팁", thick:"자료에 특정 두께 지정 없음", limits:"블로그 작성자가 만들었다고 밝힌 방법.", src:"himusic 파이브슬로프",
 calc:null, tip:{h:10,tips:2,text:"10시 2팁"}, th:null},

{id:"fh7", name:"대회전 7쿠션 짧게 (파이브앤하프 응용)", fam:["파이브앤하프","리버스"], path:"뱅크샷, 옆돌리기, 바깥돌리기의 짧은 대회전",
 num:"단쿠션 1포인트를 3등분: 50(코너), 40, 30, 25(1포인트)", formula:"1쿠션수 = 수구수 − 7쿠션수", ex:"50 − 25 = 25",
 spin:"5½ 표준 당점", thick:"자료에 특정 두께 지정 없음", limits:"표준 보정값 사용(60 +2.5, 70 +5).", src:"양빵당구 53",
 calc:{type:"sub", inputs:[["cue","수구수",50],["arr","7쿠션수",25]], out:"1쿠션수"}, tip:{h:1.5,tips:3,text:"5½ 표준 당점"}, th:null, simplicity:4},

// ---------- 플러스 ----------
{id:"plus2", name:"플러스투 (수구수 20~50)", fam:["플러스","앞돌리기/오마시"], path:"긴 쿠션 출발 → 짧은 쿠션(1쿠션) → 긴 쿠션 → 긴 쿠션 (앞돌리기 등에 사용)",
 num:"장쿠션 수구수는 1칸에 10씩. 단쿠션 1쿠션수는 첫 반 칸이 20, 반 칸마다 10씩. 3쿠션수는 수구수와 같은 번호.",
 formula:"3쿠션수 = 수구수 + 1쿠션수", ex:"30 + 20 = 50, 20 + 20 = 40, 50 + 50 = 100(단쿠션 1/2)",
 spin:"1시 30분 3팁", thick:"자료에 특정 두께 지정 없음", limits:"수구수 20~50. 이름 이유: 1쿠션수가 수구수의 2배가 되는 기준선이 있어서.",
 src:"himusic 플러스투 1탄", calc:{type:"plus2", inputs:[["cue","수구수",30],["aim","1쿠션수",20]], out:"3쿠션수"},
 tip:{h:1.5,tips:3,text:"1시 30분 3팁"}, th:null, simplicity:5, kind:"plus2"},

{id:"plus2short", name:"플러스투 짧은각 (수구수 5~15)", fam:["플러스"], path:"짧은각 출발의 플러스투",
 num:"플러스투와 같음", formula:"표로 외움 (1쿠션수, 도착)", ex:"수구 5: (20,25)(25,30)(30,35) / 수구 10: (20,30)(27.5,37.5)(35,45) / 수구 15: (20,35)(30,45)(40,55)",
 spin:"1시 반 3팁", thick:"자료에 특정 두께 지정 없음", limits:"수구수 5~15. 짧은각에서는 1쿠션 값이 달라짐.", src:"himusic 플러스투 2탄",
 calc:{type:"plus2short", inputs:[["cue","수구수(5·10·15)",10],["aim","1쿠션수",20]], out:"3쿠션수"}, tip:{h:1.5,tips:3,text:"1시 반 3팁"}, th:null, simplicity:2},

{id:"plus2bank", name:"플러스투 코너·뱅크", fam:["플러스","뱅크","코너"], path:"뱅크샷, 투뱅크, 앞돌리기. 코너로 보냄",
 num:"내 쪽 긴 쿠션: 왼쪽 코너 −10, −5, 0, 5, 10(가운데), 15, 17.5, 20", formula:"도착 = 출발 ÷ 2", ex:"15 → 7.5, 10 → 5, 5 → 2.5, 0 → 0, −5 → −2.5, −10 → −5. 예외: 17.5 → 10, 20 → 15",
 spin:"옆단 3팁 (9시)", thick:"자료에 특정 두께 지정 없음", limits:"코너로 보내야 함. 같은 '플러스투' 이름이 더하기 공식과 나누기 공식으로 다르게 설명됨.",
 src:"himusic 플러스투 코너·뱅크 (에스와이 스포츠 영상 정리)", calc:{type:"half", inputs:[["cue","출발",10]], out:"도착"}, tip:{h:9,tips:3,text:"9시 옆단 3팁"}, th:null, simplicity:4},

{id:"plusclassic", name:"영어권 Plus (기본, 출발 20 미만)", fam:["플러스"], path:"KLL (짧은·긴·긴 쿠션)",
 num:"영어권 다이아몬드 번호", formula:"1쿠션 겨냥 = 도착 − 출발", ex:"35 − 10 = 25", spin:"회전 4", thick:"자료에 특정 두께 지정 없음",
 limits:"출발 20 미만, 도착 40까지. 도착 40 초과면 (도착 − 출발) + 보정, 예 (50 − 10) + 40 = 80.", src:"Maestro del Billar, The Bible of the Plus System",
 calc:{type:"rsub", inputs:[["arr","도착",35],["cue","출발",10]], out:"1쿠션 겨냥"}, tip:null, th:null, simplicity:4},

{id:"plusspin2", name:"영어권 Plus (출발 20~60, 회전 2)", fam:["플러스"], path:"KLL",
 num:"영어권 다이아몬드 번호", formula:"도착 = 출발 + 겨냥", ex:"30 + 15 = 45", spin:"회전 2", thick:"자료에 특정 두께 지정 없음",
 limits:"출발 20~60. 국내 플러스투 더하기 공식과 같은 모양.", src:"Maestro del Billar Plus System",
 calc:{type:"add", inputs:[["cue","출발",30],["aim","겨냥",15]], out:"도착"}, tip:null, th:null, simplicity:5},

{id:"plusx4", name:"영어권 4배 Plus", fam:["플러스"], path:"KLL", num:"다이아몬드 거리", formula:"겨냥 = 다이아몬드 거리 × 4", ex:"5 × 4 = 20",
 spin:"회전 4", thick:"자료에 특정 두께 지정 없음", limits:"", src:"Maestro del Billar Plus System", calc:{type:"mul", k:4, inputs:[["d","다이아몬드 거리",5]], out:"겨냥"}, tip:null, th:null, simplicity:4},

{id:"plushalf", name:"영어권 하프 Plus", fam:["플러스"], path:"KLL", num:"다이아몬드 거리", formula:"겨냥 = 다이아몬드 거리 ÷ 2", ex:"4 ÷ 2 = 2",
 spin:"회전 4", thick:"자료에 특정 두께 지정 없음", limits:"", src:"Maestro del Billar Plus System", calc:{type:"div", k:2, inputs:[["d","다이아몬드 거리",4]], out:"겨냥"}, tip:null, th:null, simplicity:4},

{id:"pluscorner0", name:"영어권 무회전 코너 Plus", fam:["플러스","코너","무회전"], path:"코너로 보내는 Plus", num:"영어권 번호", formula:"도착 = 출발 + 20", ex:"출발 10 → 30",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"", src:"Maestro del Billar Plus System", calc:{type:"addk", k:20, inputs:[["cue","출발",10]], out:"도착"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:5},

// ---------- 무회전 ----------
{id:"half", name:"무회전 하프 시스템 (옆돌리기)", fam:["무회전","옆돌리기/하꾸·제각"], path:"옆돌리기, 무회전",
 num:"출발값·1쿠션수를 포인트 단위로 읽음", formula:"도착 = 출발값 − 1쿠션수", ex:"5 − 4 = 1",
 spin:"무회전. 회전 1팁당 반대편 0.5포인트 이동한다는 설명도 있음", thick:"자료에 특정 두께 지정 없음", limits:"가장 기본적인 무회전 시스템.",
 src:"himusic 옆돌리기 하프 시스템", calc:{type:"halfside", inputs:[["cue","출발값",5],["aim","1쿠션수",4]], out:"도착"}, tip:{h:12,tips:1,text:"무회전(상단)"}, th:null, simplicity:5, kind:"half"},

{id:"halvesEn", name:"영어권 Halves (하프)", fam:["무회전"], path:"무회전 중간점", num:"영어권 다이아몬드 번호", formula:"겨냥점 = 출발값 ÷ 2", ex:"6 ÷ 2 = 3",
 spin:"옆 회전 없음", thick:"자료에 특정 두께 지정 없음", limits:"", src:"Maestro del Billar Halves System",
 calc:{type:"div", k:2, inputs:[["cue","출발값",6]], out:"겨냥점"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:5},

{id:"nospin", name:"무회전 시스템 (옆돌리기)", fam:["무회전","옆돌리기/하꾸·제각"], path:"옆돌리기, 무회전", num:"수구수는 파이브앤하프와 같고 1포인트당 10",
 formula:"1쿠션수 = 수구수 − 3쿠션수", ex:"50 − 20 = 30", spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 옆돌리기 무회전 시스템",
 calc:{type:"sub", inputs:[["cue","수구수",50],["arr","3쿠션수",20]], out:"1쿠션수"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:5},

{id:"two3", name:"무회전 2/3 시스템", fam:["무회전","옆돌리기/하꾸·제각"], path:"무회전으로 긴 쿠션 코너 쪽을 치는 옆돌리기. 짧은각·긴각",
 num:"긴 쿠션 수구수 1포인트당 10. 긴각 쪽 단쿠션은 첫 포인트 90, 반 포인트 100, 1포인트 120.", formula:"3쿠션수 = 수구수 × 2/3", ex:"30 → 20, 60 → 40, 90 → 60, 10 → 7, 50 → 33",
 spin:"12시 상단 1~2팁, 1~2레일 힘으로 부드럽게", thick:"자료에 특정 두께 지정 없음", limits:"단쿠션 1포인트(120)까지만. 0.7을 곱해 짧은각은 공 반 개, 긴각은 공 한 개 짧게 보는 방법도 있음.",
 src:"himusic 무회전 2/3 시스템", calc:{type:"two3", inputs:[["cue","수구수",60]], out:"3쿠션수"}, tip:{h:12,tips:2,text:"12시 상단 2팁 무회전"}, th:null, simplicity:4, kind:"two3"},

{id:"nyb", name:"뉴욕바비 (무회전 플러스 1/2)", fam:["무회전","코너"], path:"코너를 치는 무회전", num:"칸 단위", formula:"도착 = 출발 × 1.5", ex:"10 → 15, 20 → 30, 30 → 45, 5 → 7.5",
 spin:"무회전. 회전 1팁당 단쿠션 1칸 더 이동", thick:"자료에 특정 두께 지정 없음", limits:"코너를 침", src:"himusic 뉴욕바비",
 calc:{type:"mul", k:1.5, inputs:[["cue","출발",20]], out:"도착"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:5},

{id:"reflect", name:"리플렉션 시스템", fam:["무회전","코너"], path:"코너를 기준으로 하는 경로", num:"반 포인트 단위 5, 10, 15, 20", formula:"3쿠션 도착 = 출발 + 5", ex:"출발 10 → 15",
 spin:"12시 2팁 무회전", thick:"자료에 특정 두께 지정 없음", limits:"코너를 정확히 겨냥. 4쿠션 라인은 입사·반사 대칭.", src:"himusic 리플렉션",
 calc:{type:"addk", k:5, inputs:[["cue","출발",10]], out:"3쿠션 도착"}, tip:{h:12,tips:2,text:"12시 2팁 무회전"}, th:null, simplicity:5},

{id:"sym3", name:"3포인트 대칭", fam:["무회전"], path:"긴 쿠션 3포인트를 치는 대칭 이동", num:"긴 쿠션 번호", formula:"반대쪽 긴 쿠션의 같은 숫자로 대칭 이동", ex:"수구 35, 1쿠션 30 → 반대쪽 35",
 spin:"1시 30분 또는 2시 2~3팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 3포인트 대칭", calc:null, tip:{h:1.5,tips:2.5,text:"1시 30분 또는 2시 2~3팁"}, th:null},

{id:"nospin4", name:"무회전 4쿠션 라인", fam:["무회전"], path:"무회전 입사·반사 4쿠션", num:"표: 수구 10·20·30·40 → 4쿠션 10·20·30·40 / 50·60·70·80 → 45·50·55·60",
 formula:"정사각형 안에서는 맞은편, 넘으면 넘은 거리의 절반", ex:"수구 60 → 1쿠션 30 → 4쿠션 50", spin:"무회전, 반 칸 늘 때 1팁 추가", thick:"공 먼저 칠 때는 2/8 이하",
 limits:"", src:"himusic 무회전 4쿠션 라인", calc:null, tip:{h:12,tips:1,text:"무회전"}, th:2},

// ---------- 곱하기 ----------
{id:"corner5", name:"코너 5 시스템 (국내)", fam:["곱하기","코너"], path:"코너 쪽 경로", num:"출발(긴 쿠션) 0, 1.5, 2, 2.5…5 / 도착(짧은 쿠션) 4, 6, 8, 10 / 첫 쿠션 0, 10, 20…60",
 formula:"1쿠션값 = 출발 × 도착", ex:"3 × 6 = 18", spin:"옆단 3팁 고정", thick:"자료에 특정 두께 지정 없음",
 limits:"영어권 Corner Five(Base 50)는 뺄셈이라 이름만 같고 계산이 다름.", src:"himusic 코너 5", calc:{type:"mul2", inputs:[["cue","출발",3],["arr","도착",6]], out:"1쿠션값"},
 tip:{h:3,tips:3,text:"옆단 3팁"}, th:null, simplicity:4},

{id:"base50", name:"영어권 Base 50 / Corner Five", fam:["코너","파이브앤하프"], path:"코너 쪽 경로", num:"코너 기준 50", formula:"겨냥점 = 출발값 − 세 번째 쿠션 목표값", ex:"50 − 20 = 30",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"국내 코너 5(곱하기)와 다름.", src:"Maestro del Billar Base 50",
 calc:{type:"sub", inputs:[["cue","출발값",50],["arr","목표값",20]], out:"겨냥점"}, tip:null, th:null, simplicity:5},

{id:"sys7", name:"7시스템", fam:["곱하기","앞돌리기/오마시","비껴치기"], path:"앞돌리기, 비껴치기, 빈쿠션", num:"포인트 단위", formula:"1쿠션수 = 수구 포인트 × 도착 포인트", ex:"2.5 × 6 = 15, 3.5 × 6 = 21, 무회전: 4 × 6 = 24",
 spin:"무회전 7시스템은 상단 2팁 무회전", thick:"자료에 특정 두께 지정 없음", limits:"3쿠션 수가 7포인트씩 늘어서 붙은 이름.", src:"himusic 7시스템",
 calc:{type:"mul2", inputs:[["cue","수구 포인트",2.5],["arr","도착 포인트",6]], out:"1쿠션수"}, tip:{h:12,tips:2,text:"무회전 상단 2팁"}, th:null, simplicity:4},

{id:"tokyo", name:"도쿄 시스템", fam:["곱하기","뱅크"], path:"멀리 있는 2뱅크, 걸어치기, 앞돌리기 공 먼저, 비껴치기",
 num:"출발값 십의 자리 사용(50→5). 2쿠션(짧은 쿠션) 위에서 4, 가운데 6, 8, 아래 코너 10. 1쿠션 긴 쿠션 10씩.", formula:"1쿠션 = 출발값(십의 자리) × 2쿠션값", ex:"5 × 6 = 30, 4 × 6 = 24, 6 × 8 = 48",
 spin:"영상의 당점은 상단 오른쪽 회전", thick:"자료에 특정 두께 지정 없음", limits:"2쿠션 자리를 먼저 정하고 거꾸로 1쿠션을 찾음.", src:"himusic 도쿄시스템 (에스와이 스포츠 영상 정리)",
 calc:{type:"mul2", inputs:[["cue","출발값(십의 자리)",5],["arr","2쿠션값",6]], out:"1쿠션"}, tip:null, th:null, simplicity:4},

{id:"ldlmul", name:"장단장 곱하기", fam:["곱하기"], path:"장단장", num:"시작 5, 4.5, 4, 3.5, 3 / 도착 0, 5, 7, 9, 10", formula:"겨냥 = 도착 × 시작", ex:"7 × 3 = 21",
 spin:"무회전, 부드럽게", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 장단장 곱하기", calc:{type:"mul2", inputs:[["arr","도착",7],["cue","시작",3]], out:"겨냥"},
 tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:4},

{id:"ddjmul", name:"무회전 단단장 더블쿠션 (곱하기)", fam:["곱하기","더블쿠션","무회전"], path:"단단장 더블쿠션", num:"하프 시스템 응용", formula:"1쿠션값 = 수구수 × 3쿠션값", ex:"5.5 × 7 = 38.5",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"기준점으로만 사용.", src:"himusic 노잉글리쉬 단단장 더블쿠션", calc:{type:"mul2", inputs:[["cue","수구수",7],["arr","3쿠션값",5.5]], out:"1쿠션값"},
 tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:4},

// ---------- 코너 ----------
{id:"joy35", name:"조이 짧은각 35와 1/2 (터키)", fam:["코너"], path:"짧은각", num:"1쿠션은 긴 쿠션 0 고정", formula:"수구 35 이하: 3쿠션수 = (수구수 + 35) ÷ 2 / 수구 50 이상: 3쿠션수 = 40 + (수구수 − 50) ÷ 4",
 ex:"35 → 35, 20 → 27.5, 5 → 20 / 60 → 42.5, 80 → 47.5", spin:"9시 3팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 35와 1/2",
 calc:{type:"joy", inputs:[["cue","수구수",20]], out:"3쿠션수"}, tip:{h:9,tips:3,text:"9시 3팁"}, th:null, simplicity:3},

{id:"cornerlimit", name:"코너 한계각 4쿠션", fam:["코너"], path:"코너로 보내 4쿠션", num:"출발 내 앞 긴 쿠션 1~6", formula:"출발 숫자 = 4쿠션 도착 숫자", ex:"출발 3 → 도착 3",
 spin:"9시 3팁", thick:"자료에 특정 두께 지정 없음", limits:"1 짧게 하려면 10시.", src:"himusic 코너 한계각", calc:null, tip:{h:9,tips:3,text:"9시 3팁"}, th:null},

{id:"sidecorner", name:"옆돌리기 코너", fam:["코너","옆돌리기/하꾸·제각"], path:"옆돌리기로 코너", num:"파이브앤하프 라인", formula:"출발 60 → 1쿠션 0, 65 → 10, 70 → 20, 80 → 30, 90 → 40", ex:"출발 70 → 1쿠션 20",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"긴각 약 3칸 기울기면 코너.", src:"himusic 옆돌리기 코너", calc:null, tip:null, th:null},

// ---------- 기울기 ----------
{id:"ball", name:"볼 시스템", fam:["옆돌리기/하꾸·제각"], path:"기울기로 두께와 당점을 정함", num:"기울기·위치 값", formula:"기울기값 + 1적구 위치값 + 2적구 위치값 = 두께수 + 당점수", ex:"합을 두께와 당점으로 나눔",
 spin:"당점 숫자표 사용(4 = 중앙 느낌팁 기준)", thick:"절반에 가까울수록 좋음", limits:"", src:"himusic 볼 시스템 1~3편", calc:null, tip:null, th:4},

{id:"ballskew", name:"엇각 옆돌리기 볼시스템", fam:["옆돌리기/하꾸·제각"], path:"엇각 옆돌리기", num:"기울기: 테이블 폭을 지나는 동안 옆으로 간 칸수. 45도 = 4칸", formula:"1적구 기울기 + 내 공 기울기 + 2적구 값 = 두께 + 팁",
 ex:"2 + 2 + 2 = 6 → 4두께 2팁 또는 3두께 3팁", spin:"팁 최대 4, 당점은 아래쪽", thick:"4~5두께가 좋음", limits:"너무 얇으면 불리.", src:"himusic 엇각 옆돌리기 볼시스템",
 calc:{type:"sum3", inputs:[["a","1적구 기울기",2],["b","내 공 기울기",2],["c","2적구 값",2]], out:"두께 + 팁"}, tip:null, th:4, simplicity:3},

{id:"sys03", name:"03시스템 (영삼)", fam:["비껴치기","더블쿠션"], path:"긴각 비껴치기, 더블쿠션 연장선", num:"출발 값: 왼쪽 짧은 쿠션 한 칸에 1 / 1적구 값: 위 긴 쿠션 두 칸에 1",
 formula:"1적구 값 − 출발 값 = 0이면 3칸 기울기 (1이면 4칸, −1이면 2칸)", ex:"2 − 2 = 0 → 3칸", spin:"무회전, 더 내리려면 1팁에 한 칸", thick:"절반보다 얇게",
 limits:"", src:"himusic 03시스템", calc:{type:"sys03", inputs:[["b","1적구 값",2],["cue","출발 값",2]], out:"기울기 칸수"}, tip:{h:12,tips:1,text:"무회전"}, th:3, simplicity:4},

// ---------- 앞돌리기 ----------
{id:"fslope", name:"앞돌리기 기울기", fam:["앞돌리기/오마시"], path:"앞돌리기", num:"기울기 숫자", formula:"도착 = 4 − 기울기", ex:"기울기 2 → 2",
 spin:"자료 참고", thick:"절반 두께 고정", limits:"", src:"himusic 앞돌리기 기울기", calc:{type:"ksub", k:4, inputs:[["s","기울기",2]], out:"도착"}, tip:null, th:4, simplicity:5},

{id:"f9", name:"앞돌리기 9", fam:["앞돌리기/오마시"], path:"긴 축에서 짧은 축으로 45도 앞돌리기", num:"칸 숫자", formula:"두 숫자의 합이 9", ex:"1 → 8, 2 → 7, 3 → 6, 4 → 5",
 spin:"상단 2팁 무회전", thick:"자료에 특정 두께 지정 없음", limits:"45도", src:"himusic 앞돌리기 9", calc:{type:"ksub", k:9, inputs:[["s","긴 축 숫자",2]], out:"짧은 축 숫자"}, tip:{h:12,tips:2,text:"상단 2팁 무회전"}, th:null, simplicity:5},

{id:"f11", name:"앞돌리기 11 (1:1)", fam:["앞돌리기/오마시"], path:"앞돌리기", num:"칸 숫자", formula:"긴 축 1에서 짧은 축 1을 치면 긴 축 6", ex:"1 : 1 → 6",
 spin:"상단 2팁", thick:"자료에 특정 두께 지정 없음", limits:"45도가 아닐 때만.", src:"himusic 앞돌리기 11", calc:null, tip:{h:12,tips:2,text:"상단 2팁"}, th:null},

{id:"fm15", name:"앞돌리기 −15", fam:["앞돌리기/오마시","플러스"], path:"앞돌리기", num:"파이브앤하프식 번호", formula:"수구 출발값 + 1쿠션값 = 도착(3쿠션) − 15", ex:"40 − 15 = 25, 수구 15면 1쿠션 10",
 spin:"옆단 3팁", thick:"자료에 특정 두께 지정 없음", limits:"수구 출발 25 이하, 도착 50 이하. 도착 50 초과는 플러스투가 더 정확하다고 함.", src:"himusic 앞돌리기 −15",
 calc:{type:"fm15", inputs:[["arr","도착(3쿠션)",40],["cue","수구 출발값",15]], out:"1쿠션값"}, tip:{h:3,tips:3,text:"옆단 3팁"}, th:null, simplicity:4},

{id:"fdjd", name:"앞돌리기 단장단 (베트남)", fam:["앞돌리기/오마시"], path:"단장단 앞돌리기", num:"번호", formula:"보낼 위치 = 수구수 − 도착지점", ex:"25 − 20 = 5",
 spin:"기본 12시 2팁. 음수면 팁 사용, 팁당 10 이동", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 앞돌리기 단장단", calc:{type:"sub", inputs:[["cue","수구수",25],["arr","도착지점",20]], out:"보낼 위치"},
 tip:{h:12,tips:2,text:"12시 2팁"}, th:null, simplicity:5},

{id:"fhalf", name:"앞돌리기 단장단 하프", fam:["앞돌리기/오마시","무회전"], path:"앞돌리기를 길게", num:"단축·장축 0~4", formula:"4 출발에서 단축 2를 겨냥하면 도착 0(무회전). 1팁마다 긴 축 1포인트 이동", ex:"1팁 → 1, 2팁 → 2, 3팁 → 3",
 spin:"팁으로 조절, 반 칸당 1팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 앞돌리기 단장단 하프", calc:null, tip:{h:12,tips:1,text:"무회전 기준"}, th:null},

{id:"fldl", name:"단장장 앞돌리기 (다니엘 산체스)", fam:["앞돌리기/오마시"], path:"단장장 앞돌리기", num:"번호", formula:"칠 위치 = 출발 위치 + 도착 지점", ex:"출발 10 + 도착 20 = 30",
 spin:"대각선 2팁 고정", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 단장장 시스템", calc:{type:"add", inputs:[["cue","출발 위치",10],["arr","도착 지점",20]], out:"칠 위치"},
 tip:{h:1.5,tips:2,text:"대각선 2팁"}, th:null, simplicity:5},

{id:"f21", name:"무회전 2:1 (앞돌리기 길게)", fam:["앞돌리기/오마시","무회전"], path:"앞돌리기 길게", num:"번호", formula:"수구수 = 1쿠션수이면 4쿠션 긴 축 두 번째 포인트", ex:"수구 20, 1쿠션 20",
 spin:"무회전 상단 2팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 무회전 2:1", calc:null, tip:{h:12,tips:2,text:"상단 2팁 무회전"}, th:null},

// ---------- 뒤돌리기 ----------
{id:"bkan", name:"뒤돌리기 칸수", fam:["뒤돌리기/우라"], path:"뒤돌리기", num:"칸 숫자", formula:"3쿠션 도착 = 긴 축 숫자 + 짧은 축 숫자", ex:"긴 축 6 + 짧은 축 1 = 7",
 spin:"상단 2팁, 1칸 길게 = 3팁, 1칸 짧게 = 1팁", thick:"절반 두께", limits:"일직선이 아니면 기울기별로 당점·두께 조절.", src:"himusic 뒤돌리기 칸수",
 calc:{type:"add", inputs:[["cue","긴 축 숫자",6],["arr","짧은 축 숫자",1]], out:"3쿠션 도착"}, tip:{h:12,tips:2,text:"상단 2팁"}, th:4, simplicity:5},

{id:"bpattern", name:"뒤돌리기 패턴 1~4", fam:["뒤돌리기/우라"], path:"뒤돌리기 포지션·키스 회피", num:"없음", formula:"공식 없음(패턴 선택)", ex:"패턴1 3/8, 패턴2 2/8, 패턴3 1/8~2/8, 패턴4 3/8",
 spin:"자료 참고", thick:"패턴별 두께", limits:"수구가 엇각이면 사용하지 않음.", src:"himusic 뒤돌리기 패턴 (방수좋아 당구 TV 참고)", calc:null, tip:null, th:3},

// ---------- 세워치기 ----------
{id:"upslope", name:"세워치기 기울기", fam:["세워치기"], path:"세워치기", num:"기울기 숫자", formula:"절반 두께로 치면 기울기 숫자 = 도착 번호", ex:"2기울기 → 2, 3 → 3",
 spin:"4기울기 이상이면 제회전 느낌팁", thick:"절반 두께", limits:"1적구가 오른쪽 쿠션 1~5포인트 부근일 때 안정적.", src:"himusic 세워치기", calc:{type:"same", inputs:[["s","기울기",3]], out:"도착 번호"},
 tip:null, th:4, simplicity:5},

{id:"updjd", name:"무회전 단장단 세워치기", fam:["세워치기","무회전"], path:"단장단 세워치기", num:"단축 0, 10, 20, 30, 40", formula:"출발의 절반을 겨냥하면 반대쪽 같은 숫자로 대칭. 더 가야 하면 남은 거리의 1/3만큼 더 겨냥", ex:"20 → 10 → 반대쪽 20",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"키스 주의.", src:"himusic 노잉글리쉬 단장단 세워치기", calc:{type:"div", k:2, inputs:[["cue","출발",30]], out:"1쿠션수"},
 tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:4},

{id:"upjdd", name:"무회전 장단단 세워치기", fam:["세워치기","무회전","곱하기"], path:"장단단 세워치기", num:"긴 쿠션 가운데 3, 0.5씩 / 3쿠션 코너 4, 한 칸 1씩", formula:"1쿠션수 = 긴 쿠션 수구수 × 3쿠션수", ex:"3 × 5 = 15, 4 × 4 = 16, 3.5 × 7 = 22.5",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 노잉글리쉬 장단단 세워치기", calc:{type:"mul2", inputs:[["cue","긴 쿠션 수구수",3],["arr","3쿠션수",5]], out:"1쿠션수"},
 tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:4},

{id:"updjdj", name:"무회전 단장단장 세워치기", fam:["세워치기","무회전"], path:"단장단장 4쿠션 라인", num:"번호", formula:"수구수 − 1쿠션수 = 4쿠션수", ex:"40 − 5 = 35",
 spin:"12시 2팁, 부드러운 팔로우", thick:"자료에 특정 두께 지정 없음", limits:"1쿠션수 20까지.", src:"himusic 노잉글리쉬 단장단장 세워치기", calc:{type:"sub", inputs:[["cue","수구수",40],["aim","1쿠션수",5]], out:"4쿠션수"},
 tip:{h:12,tips:2,text:"12시 2팁"}, th:null, simplicity:5},

{id:"uppass", name:"비껴 세워치기", fam:["세워치기","비껴치기"], path:"비껴 세워치기", num:"기울기", formula:"기울기 5에서 절반 두께·12시 무회전이면 코너. 기울기 1 차이마다 단쿠션 1포인트", ex:"4기울기 코너 → 역회전 반 팁",
 spin:"1포인트당 1팁, 자연회전 때문에 반 팁 조정", thick:"절반 두께", limits:"1적구가 단축 2~3.5포인트 사이일 때 유리.", src:"himusic 비껴 세워치기", calc:null, tip:{h:12,tips:0,text:"12시 무회전 기준"}, th:4},

// ---------- 비껴치기 ----------
{id:"pdjd", name:"단장단 비껴치기", fam:["비껴치기"], path:"단장단 비껴치기", num:"번호", formula:"출발과 1쿠션 숫자가 같으면 코너(1-1, 3-3, 5-5). 도착 = 1쿠션수 − 출발 + 회전량", ex:"1쿠션 3 − 출발 3 = 0 (코너)",
 spin:"기본 상단 무회전 2팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 비껴치기 시스템", calc:null, tip:{h:12,tips:2,text:"상단 2팁 무회전"}, th:null},

{id:"tuzzle", name:"튜즐(띠줄)", fam:["비껴치기"], path:"비껴치기 길게", num:"단축 번호", formula:"단축 5에 1팁, 10에 2팁, 15에 3팁이면 제자리. 팁 하나에 단축 1칸", ex:"단축 10 → 2팁",
 spin:"팁으로 조절", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 튜즐", calc:null, tip:null, th:null},

{id:"pshort", name:"비껴치기 짧게", fam:["비껴치기"], path:"짧은 비껴치기", num:"칸", formula:"3쿠션 도착 = 출발에서 (1쿠션 간격 × 2)만큼 길게", ex:"간격 1칸 → 2칸 길게",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 비껴치기 짧게", calc:null, tip:null, th:null},

// ---------- 뱅크 ----------
{id:"bank1kang", name:"1뱅크 강민구", fam:["뱅크"], path:"1뱅크", num:"칸수와 기울기", formula:"3쿠션 도착 = 수구~1적구 칸 수 × 기울기 값", ex:"4 × 2.5 = 10, 5 × 3 = 15, 4 × 3.5 = 14, 5 × 4 = 20",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"기울기 값: 편안한 각도 2.5, 조금 선 각도 3, 일직선 3.5, 수구가 안쪽 4.", src:"himusic 강민구 1뱅크",
 calc:{type:"mul2", inputs:[["cue","칸 수",4],["arr","기울기 값",2.5]], out:"3쿠션 도착"}, tip:null, th:null, simplicity:4},

{id:"bank1back", name:"1뱅크 되돌아오기 5·4·3·2", fam:["뱅크"], path:"1뱅크 되돌아오기", num:"번호", formula:"1쿠션수 = 수구수 + 2쿠션수", ex:"",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 1뱅크 되돌아오기", calc:{type:"add", inputs:[["cue","수구수",5],["arr","2쿠션수",3]], out:"1쿠션수"}, tip:null, th:null, simplicity:5},

{id:"bank1dish", name:"1뱅크 접시", fam:["뱅크"], path:"1뱅크 접시", num:"칸", formula:"수구와 1적구가 일직선이면 사이 거리의 절반", ex:"6칸 → 3칸",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"레일 포인트 기준.", src:"himusic 1뱅크 접시", calc:{type:"div", k:2, inputs:[["cue","사이 거리(칸)",6]], out:"겨냥 칸"}, tip:null, th:null, simplicity:5},

{id:"putin", name:"넣어치기", fam:["뱅크"], path:"넣어치기", num:"칸", formula:"수구~1적구 간격의 절반만큼 앞의 쿠션 날", ex:"", spin:"3팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 넣어치기", calc:null, tip:{h:3,tips:3,text:"3팁"}, th:null},

{id:"hang", name:"걸어치기", fam:["뱅크"], path:"걸어치기(적구가 허공)", num:"번호", formula:"3쿠션수 = 수구수 + 1적구수 + 회전 팁수", ex:"1 + 1 + 1 = 3(코너)",
 spin:"팁수로 조절", thick:"반 두께", limits:"", src:"himusic 걸어치기", calc:{type:"sum3", inputs:[["a","수구수",1],["b","1적구수",1],["c","회전 팁수",1]], out:"3쿠션수"}, tip:null, th:4, simplicity:4},

{id:"hangdjd", name:"단장단 1뱅크 걸어치기", fam:["뱅크"], path:"단장단 1뱅크 걸어치기", num:"번호", formula:"3쿠션수 = 수구수 + 1쿠션수", ex:"1 + 2 = 3",
 spin:"옆단 3팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 단장단 1뱅크 걸어치기", calc:{type:"add", inputs:[["cue","수구수",1],["aim","1쿠션수",2]], out:"3쿠션수"}, tip:{h:3,tips:3,text:"옆단 3팁"}, th:null, simplicity:5},

{id:"bank2sub", name:"무회전 2뱅크 (뺄셈)", fam:["뱅크","무회전"], path:"장단장 2뱅크", num:"포인트당 1", formula:"1쿠션수 = 수구수 − 2쿠션수", ex:"3 − 1 = 2, 4 − 4 = 0",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"곱하기 공식 글과 번호 체계가 다름.", src:"himusic 무회전 2뱅크", calc:{type:"sub", inputs:[["cue","수구수",3],["arr","2쿠션수",1]], out:"1쿠션수"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:5},

{id:"bank2mul", name:"무회전 2뱅크 (곱하기)", fam:["뱅크","무회전","곱하기"], path:"2뱅크", num:"수구수 1포인트당 1, 2쿠션수 단축 2·3·4·5, 1쿠션값 1포인트당 10", formula:"1쿠션값 = 수구수 × 2쿠션수", ex:"5 × 3 = 15, 6 × 4 = 24",
 spin:"무회전", thick:"자료에 특정 두께 지정 없음", limits:"뺄셈 공식 글과 번호 체계가 다름.", src:"himusic 무회전 2뱅크 가이드", calc:{type:"mul2", inputs:[["cue","수구수",5],["arr","2쿠션수",3]], out:"1쿠션값"}, tip:{h:12,tips:1,text:"무회전"}, th:null, simplicity:4},

{id:"umbrella", name:"엄브렐라 (레이먼 클루망)", fam:["뱅크","파이브앤하프"], path:"2뱅크, 쿠션 먼저", num:"파이브앤하프와 같은 구조", formula:"국내 글: 수구수 = 출발 위치 − 도착 지점 / 영어 글: 겨냥 = 출발값 − 도착값 − 2적구 값", ex:"50 − 20 − 5 = 25",
 spin:"국내 글: 옆단 3팁 / 영어 글: 회전 2", thick:"자료에 특정 두께 지정 없음", limits:"국내 글: 출발각 35도까지. 두 자료의 식이 조금 다름.", src:"himusic 엄브렐라 / Maestro del Billar Umbrella",
 calc:{type:"umbrella", inputs:[["cue","출발",50],["arr","도착",20],["b2","2적구 값",5]], out:"겨냥"}, tip:{h:3,tips:3,text:"옆단 3팁(국내 글)"}, th:null, simplicity:4},

// ---------- 더블쿠션 ----------
{id:"dbl", name:"더블쿠션 계산", fam:["더블쿠션"], path:"더블쿠션", num:"번호", formula:"1쿠션 = (출발값 + 2쿠션값) ÷ 2", ex:"(28 + 2) ÷ 2 = 15",
 spin:"무회전 12시 3팁, 회전 보정 1팁에 2.5", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 더블쿠션 계산법", calc:{type:"avg", inputs:[["cue","출발값",28],["arr","2쿠션값",2]], out:"1쿠션"}, tip:{h:12,tips:3,text:"12시 3팁 무회전"}, th:null, simplicity:4},

{id:"dblrev", name:"더블쿠션 리버스", fam:["더블쿠션","리버스"], path:"더블쿠션 리버스", num:"대응표", formula:"외울 대응표: 20-0, 35-10, 50-20, 65-30, 80-40, 90-50", ex:"50 → 20",
 spin:"9시 3팁", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 더블쿠션 리버스", calc:null, tip:{h:9,tips:3,text:"9시 3팁"}, th:null},

{id:"across", name:"안더블 횡단 나누기", fam:["더블쿠션"], path:"횡단", num:"출발 숫자", formula:"첫 쿠션 = 출발 맞은편에서 (출발 ÷ 나누는 수)만큼 이동. V÷2, N÷3, M÷4", ex:"46 ÷ 2 = 23, 50 ÷ 3 ≈ 16, 38 ÷ 4 ≈ 9",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 안더블 횡단 나누기", calc:{type:"div", k:2, inputs:[["cue","출발 숫자",46]], out:"이동량(÷2)"}, tip:null, th:null, simplicity:4},

{id:"accord", name:"아코디언 (장장장 역횡단)", fam:["더블쿠션"], path:"장장장 역횡단", num:"칸", formula:"팁 1개당 긴 쿠션 반 개 이동. 2팁이면 제자리", ex:"하단 1팁 + 옆 1팁도 제자리",
 spin:"당점으로 조절", thick:"자료에 특정 두께 지정 없음", limits:"가볍고 부드럽게.", src:"himusic 아코디언", calc:null, tip:{h:2,tips:2,text:"2팁"}, th:null},

// ---------- 리버스 ----------
{id:"revend", name:"리버스앤드", fam:["리버스"], path:"뒤돌려치기 리버스", num:"출발 포인트별 표", formula:"출발 포인트별 3·4·5쿠션 표", ex:"",
 spin:"옆단 3팁 고정, 1쿠션 단축 0", thick:"자료에 특정 두께 지정 없음", limits:"3쿠션 이후 역회전.", src:"himusic 리버스앤드", calc:null, tip:{h:3,tips:3,text:"옆단 3팁"}, th:null},

{id:"revfh", name:"파이브앤하프 기반 리버스", fam:["리버스","파이브앤하프"], path:"리버스", num:"파이브앤하프 번호", formula:"1쿠션수 = 수구수 − 3쿠션수 + 보정값", ex:"60 − 5 + 1 = 56",
 spin:"자료 참고", thick:"자료에 특정 두께 지정 없음", limits:"수구 40~70.", src:"himusic 파이브앤하프 리버스", calc:{type:"revfh", inputs:[["cue","수구수",60],["arr","3쿠션수",5],["c","보정값",1]], out:"1쿠션수"}, tip:null, th:null, simplicity:3},

{id:"revlong", name:"긴 축 출발 리버스", fam:["리버스"], path:"리버스", num:"하프 연장", formula:"긴 축 1포인트 올라갈 때마다 보정 −1", ex:"",
 spin:"옆단 3팁 + 살짝 상단", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 장축 출발 리버스", calc:null, tip:{h:3,tips:3,text:"옆단 3팁 + 살짝 상단"}, th:null},

{id:"vnspin", name:"베트남 대회전 스핀", fam:["리버스","앞돌리기/오마시"], path:"대회전", num:"번호", formula:"1쿠션수 = 수구수 − 4쿠션수", ex:"15 − 0 = 15, 20 − 5 = 15",
 spin:"3팁 최대 회전, 롱 팔로우", thick:"자료에 특정 두께 지정 없음", limits:"", src:"himusic 베트남 대회전", calc:{type:"sub", inputs:[["cue","수구수",20],["arr","4쿠션수",5]], out:"1쿠션수"}, tip:{h:3,tips:3,text:"3팁 최대 회전"}, th:null, simplicity:5},

{id:"big6", name:"긴각 대회전 6쿠션 라인", fam:["리버스"], path:"대회전 6쿠션", num:"칸", formula:"긴각 출발은 출발의 절반 되는 반대 지점: 1칸 → 반 칸, 2칸 → 1칸, 3칸 → 1.5칸", ex:"2칸 출발 → 반대편 1칸",
 spin:"3팁, 조금 강한 롱 팔로우", thick:"자료에 특정 두께 지정 없음", limits:"4칸 출발은 각도가 민감.", src:"himusic 긴각 대회전 6쿠션", calc:{type:"div", k:2, inputs:[["cue","출발 칸",3]], out:"반대편 도착 칸"}, tip:{h:3,tips:3,text:"3팁"}, th:null, simplicity:4},

// ---------- 원리 ----------
{id:"parallel", name:"평행이동법 (원리)", fam:["무회전","옆돌리기/하꾸·제각","뒤돌리기/우라","앞돌리기/오마시"], path:"옆·뒤·세워·앞·비껴치기 모두", num:"라인 값 = 출발 − 1쿠션",
 formula:"3쿠션 지점과 1적구의 중간점을 코너와 잇고, 그 선을 1적구로 평행이동 → 1쿠션", ex:"20 라인 = 출발 30에 1쿠션 10", spin:"기본 무회전, 가볍게", thick:"3/8~4/8",
 limits:"선 긋기 방법이라 숫자 계산기가 따로 없음.", src:"himusic 평행이동법 (양빵당구 양샘레슨 76)", calc:null, tip:{h:12,tips:1,text:"무회전"}, th:3.5},

{id:"line45", name:"긴각 출발 45도 라인 (원리)", fam:["옆돌리기/하꾸·제각","뒤돌리기/우라","뱅크"], path:"긴각 출발 3뱅크, 옆돌리기, 뒤돌리기", num:"포인트",
 formula:"45도 라인이 긴 쿠션에 닿는 곳에서 반 포인트 앞을 겨냥하면 코너", ex:"", spin:"첫 쿠션 뒤 3팁이면 반 포인트 길게", thick:"자료에 특정 두께 지정 없음",
 limits:"짧은 쿠션 쪽 긴각 출발.", src:"himusic 긴각 출발 45도 라인", calc:null, tip:null, th:null}
];

window.NAMED_ONLY = ["로드리게스","일출일몰","거미줄","플로리다 백업","월트의 뱅크샷","클럭","지그재그","40 도착","40유로","엑스트라 이펙트","오픈 플레이트","V 시스템","시드","투볼라지","3/8 테이블","플러스원","트랙","X-Ray Plus","Mirror Plus","Speed Plus","Half of Zero","Simple Plus","VK+ Plus","도쿄 외 영어권 Plus 변형","35½ 시스템"];

window.DISAGREE = [
"파이브앤하프 기본 당점: 2시 반 3팁(himusic) / 1시 30분 3팁(양빵당구).",
"코너 숫자: 자료에 따라 코너를 50, 80 등으로 둠. 칸 간격도 10, 5, 1, 0.5로 다름.",
"플러스투: 더하기(수구 + 1쿠션 = 도착)와 코너·뱅크용 나누기(도착 = 출발 ÷ 2)가 같은 이름으로 설명됨.",
"코너 5: 국내 블로그는 곱하기, 영어권 Corner Five(Base 50)는 뺄셈.",
"무회전 2뱅크: 뺄셈 공식 글과 곱하기 공식 글이 있음(번호 체계 차이).",
"엄브렐라: 국내 글과 영어 글의 식에 2적구 값 포함 여부가 다름.",
"외각·내각: 계산법 이름으로 확인되지 않음. 바깥각(뒤돌리기)·안쪽각(앞돌리기)을 뜻했을 가능성만 있음."
];
