# 비 더 레전드

고교 야구부나 아카데미에서 출발한 가상 선수 한 명의 야구 인생을 진행하는 한국어 웹 게임입니다. 아마추어 시즌을 마치면 KBO·NPB·MLB·대만 CPBL의 프로 무대에 도전합니다.

## 실행

Node.js 22.13 이상과 npm이 필요합니다.

```text
npm ci
npm run dev
```

개발 서버가 출력한 로컬 URL을 여세요. 기본 포트는 5173입니다. 별도 데이터베이스나 API 키 없이 게임을 플레이할 수 있습니다.

```text
npx tsc --noEmit
npm run build
```

빌드한 Cloudflare Worker를 로컬에서 확인하려면 `npm start`를 사용합니다. `npm run build`는 배포하지 않습니다.

Vercel은 `vercel.json`의 Next.js 프리셋과 `npm run build:vercel`을 사용합니다. Vercel 프로젝트에 Output Directory 재정의가 설정되어 있으면 해제하고 Next.js 기본값을 사용하세요.

## 플레이 흐름

1. 타자 또는 투수를 고르고 포지션이나 보직과 아바타를 선택한 뒤 이름과 국적을 정합니다.
2. 국적에 따라 표시되는 한국·일본·대만·미국의 고교 야구부 또는 도미니카공화국·베네수엘라의 야구 아카데미를 고릅니다.
3. 플레이 스타일과 집중 육성 능력치 최대 두 개를 선택합니다.
4. 시즌 준비 화면에서 훈련과 시즌 운영을 정하고 시즌을 진행합니다.
5. 성적·능력치 변화·주요 사건과 가상 언론·팬 반응을 확인합니다.
6. 고교 또는 아카데미에서 17세부터 세 시즌을 뜁니다. 한국·일본·대만 고교 선수가 19세 시즌을 마치면 잠재력에 따라 MLB 국제 아마추어 계약 제안을 받을 수 있습니다. 수락하면 다음 시즌 MLB에 입단하고, 제안이 없거나 모두 거절하면 신인 드래프트에 참가합니다. 지명되면 해당 구단에 입단합니다. 미지명되면 대학들이 경기 실적과 포지션을 심사하며, 합격한 대학 중 하나를 골라 진학합니다. 진학한 뒤에는 1~4학년 시즌마다 드래프트에 참가합니다. 합격한 대학이 없거나 대학 마지막 드래프트에서 미지명되면 은퇴합니다. 프로에서 활약하면 다른 리그의 계약 제안도 받을 수 있습니다.
7. 은퇴 후 커리어 카드와 게임 내 통합 명예의 전당 결과를 확인합니다.

선수는 OVR 45에서 시작합니다. 타자는 컨택·파워·선구안·주루·수비·송구, 투수는 구속·구위·제구·변화구·스태미나·회복을 사용합니다. 선수는 모두 가상이며 실제 선수 명단을 재현하지 않습니다.

## 현재 게임 범위

아마추어 시작 소속은 총 5,048곳입니다. 학교와 아카데미 이름은 한글로 표시하며, 검색창에는 한글 이름·원어 이름·지역을 입력할 수 있습니다. 아마추어 기록과 프로 통산 성적은 따로 집계합니다. 드래프트는 시작 국가에 따라 KBO(한국), NPB(일본), CPBL(대만), MLB(미국·도미니카공화국·베네수엘라)에서 열립니다.

고교·아카데미, 대학, 프로는 상대 팀 수준과 출전 경쟁을 달리 적용합니다. 드래프트는 최근 시즌과 같은 단계의 누적 기록을 함께 평가합니다. 타자는 최소 타석과 OPS, 투수는 보직별 최소 투구량과 평균자책점·WHIP 기준을 충족해야 지명 대상이 됩니다.

한국 고교 시즌에는 주말리그 전반기·후반기와 신세계 이마트배, 황금사자기, 청룡기, 대통령배, 봉황대기가 열립니다. 전반기 권역 성적은 황금사자기·청룡기 진출에, 후반기 성적과 이마트배 성적은 대통령배 진출에 반영합니다. 전국대회는 게임용 32강 토너먼트로 진행합니다. 시즌 종료 화면에서 대회별 기록과 진출 결과를 확인하고 상세 기록에서 대회를 골라 경기 목록을 볼 수 있습니다. [2026 고교야구 일정](https://school.jbedu.kr/insang/M010414/) · [황금사자기 대회 안내](https://www.donga.com/news/amp/all/20260429/133831552/2) · [대통령배 대회 안내](https://www.joongang.co.kr/article/25440808)

해외 고교·아카데미 시즌도 나라별 일정으로 진행합니다. 실제 대회를 참고해 참가 팀 수, 진출 기준, 대진을 게임 규모에 맞게 조정했으며 교류전은 경기 경험을 쌓을 수 있도록 별도로 편성했습니다.

| 국가 | 게임 내 고교·아카데미 대회 | 참고 자료 |
| --- | --- | --- |
| 일본 | 춘계 고교 교류전과 도도부현 대회, 여름 고시엔 지방대회와 전국 본선. 추계 도도부현·권역대회와 메이지진구 고교부는 1·2학년 일정입니다. 2·3학년 봄 고시엔(센바쓰) 출전에는 전년도 추계 권역 성적을 반영합니다. | [센바쓰 요강](https://www.jhbf.or.jp/senbatsu/2026/guidance/) · [여름 지방대회 일정](https://www.jhbf.or.jp/topics/info/260610_1.html) · [추계 권역 일정](https://jhbf.or.jp/topics/detail/621) · [메이지진구 대진 안내](https://jhbf.or.jp/topics/detail/624) |
| 대만 | 전국 고교 목제배트 리그 1~3차와 결선, 대만 고교 교류전, 타오위안컵 고교부, 중신배 흑표기 전국고교야구대회. | [목제배트 리그 규정](https://www.ctsbf.edu.tw/goods-view.html?id=172) · [타오위안컵](https://taoyuancup.eduweb.tw/ta2026/Module/Home/Index.php) · [흑표기 대회 일정](https://xc.hlc.edu.tw/~xc_bulletin/modules/news/index.php?id=130797&page=department) |
| 미국 | 텍사스 UIL은 주 내 학교로 게임용 지구를 편성하고 정규리그 상위권이 주 챔피언십에 진출합니다. 조지아 GHSA는 정규시즌과 주 챔피언십을 치릅니다. 캘리포니아 CIF는 남부 섹션 정규리그·챔피언십을 거쳐 서던 캘리포니아 권역대회와 주 챔피언십으로 이어집니다. | [텍사스 UIL](https://www.uiltexas.org/baseball) · [조지아 GHSA](https://www.ghsa.net/beginning-ending-dates-2026-2027) · [캘리포니아 CIF 남부 섹션](https://cifss.org/sports/baseball/) |
| 도미니카공화국 | 아카데미 교류리그 전·후반기와 MLB 아마추어 스카우팅 리그 권역전·결선. 스카우팅 리그는 18세까지 참가할 수 있으며, 실제 권역 선발팀 대진을 아카데미 대항전으로 구성했습니다. | [MLB 권역별 운영](https://www.mlb.com/es/amateur-scouting-league) · [MLB 참가 연령](https://www.mlb.com/mets/news/mlb-amateur-scouting-league-faq) |
| 베네수엘라 | 아라과 등 실제 아카데미 대회에서 착안한 베네수엘라 아카데미 권역리그와 플레이오프. 2019년 국제 행사에 참가한 베네수엘라 유망주 사례를 참고해 MLB 트레이너 파트너십 쇼케이스를 아카데미 3경기 일정으로 각색했습니다. | [마라카이 프로스펙트 리그](https://www.maracayprospectleague.com/about) · [MLB 쇼케이스 기록](https://www.mlb.com/news/top-performers-at-trainer-partnership-program) |

대학 선택 목록에는 국가별 실제 대학 야구팀을 수록했습니다. 대학 야구 대회 성적을 참고해 게임 내 모집 단계별 합격선을 기본 42~47점, 경쟁 49~56점, 상위 58~66점으로 설정했습니다. 학교별 모집 포지션과 합격 결과는 게임에서 모의 평가합니다. 교표의 개별 출처는 `lib/college-marks-asia.ts`와 `lib/college-marks-americas.ts`에 있습니다.

대학에 진학하면 소속 국가의 리그와 대회를 치릅니다. 참가 팀 수와 대진은 게임용으로 줄였습니다. 일본 전국대회와 미국 NCAA 일정에는 진학 후보 외의 실제 대학도 상대 팀으로 등장합니다. 대회별 팀 성적과 선수 기록, 경기 목록은 시즌 종료 화면에서 확인할 수 있습니다.

| 국가 | 게임 내 대학 대회 | 참고 자료 |
| --- | --- | --- |
| 한국 | KUSF 대학야구 U-리그와 왕중왕전, 전국대학야구선수권대회 조별리그와 본선, 대통령기 전국대학야구대회, 전국체육대회 대학부 | [U-리그 운영](https://kubf-baseball.com/bbs/board.php?bo_table=MC05&wr_id=97) · [선수권 대진](https://www.kubf-baseball.com/bbs/board.php?bo_table=MC05&wr_id=121) · [대통령기 대진](https://www.kubf-baseball.com/bbs/board.php?bo_table=MC05&wr_id=120) · [전국체전 경기 일정](https://www.kubf-baseball.com/baseball/schedule.php) |
| 일본 | 도쿄 6대학 야구 봄·가을 리그. 각 리그 우승교는 전일본 대학야구 선수권대회와 메이지진구 야구대회 대학부에 각각 진출 | [도쿄 6대학 리그](https://big6.gr.jp/game/league/2026s/2026s_schedule.html) · [전일본선수권](https://www.jubf.net/system/prog/teams.php?k=all&m=pc&s=2026) · [메이지진구대회](https://www.jubf.net/system/prog/teams.php?e=jingu&k=all&m=pc&s=2026) |
| 대만 | UBL 대학야구리그 공개 1부가 12월에 시작하고, 2차 리그와 결선은 이듬해 1월에 진행 | [대만 대학체육총회 대회 규정](https://ctusf.org.tw/upload/news/20261027024849_1.pdf) |
| 미국 | NCAA 디비전 I 정규시즌, 리저널, 슈퍼 리저널, 남자 대학 월드시리즈(MCWS) | [NCAA 챔피언십 대진표](https://www.ncaa.com/_flysystem/public-s3/files/2026%20NCAA%20Division%20I%20Baseball%20Championship%20Bracket.pdf) |
| 도미니카공화국 | 대학야구리그 코파 반레세르바스와 상위 4개 팀 플레이오프 | [국가야구위원회 대회 안내](https://dcnb.gob.do/noticias/dcnb-anuncia-la-cuarta-version-de-la-liga-de-beisbol-universitario/) |
| 베네수엘라 | 게임에서 구성한 대학 교류리그와 2017년 전국 대학체육대회 야구 기록에서 착안한 JUVINEU 토너먼트 | [UNEXPO 2017년 대학체육대회 회보](https://notiunexpo.wordpress.com/wp-content/uploads/2017/08/boletin_23_2017listo.pdf) |

| 국가 | 소속 수 | 명단 범위 |
| --- | ---: | --- |
| 한국 | 78 | [2026 봉황대기 참가 고교 야구부](https://bonghwang.hankookilbo.com/school/) |
| 일본 | 3,608 | [2026 여름 선수권 49개 지역대회](https://smart.asahi.com/v/koshien/stats/summer/y2026.php), 47개 도도부현 |
| 대만 | 41 | [114학년도 경식 목재배트 리그](https://www.ctsbf.edu.tw/goods-team_list.html?id=160) 참가교 |
| 미국 | 1,230 | [텍사스 UIL 2026–27 편성표](https://www.uiltexas.org/baseball/alignments)와 기존 캘리포니아·조지아 고교 |
| 도미니카공화국 | 53 | [MLB 트레이너 파트너십](https://www.mlb.com/trainer-partnership/dominican-republic) 아카데미 |
| 베네수엘라 | 38 | [MLB 트레이너 파트너십](https://www.mlb.com/trainer-partnership/venezuela) 아카데미 |

일본 학교의 한글 표기는 일본어 학교명 읽기 자료를 바탕으로 정리했습니다. 원래의 대회 표기와 검색 별칭도 저장합니다. [주오대학 고교 코드표](https://www.chuo-u.ac.jp/uploads/2026/06/5554_%E9%AB%98%E6%A0%A1%E3%82%B3%E3%83%BC%E3%83%89.pdf)

교표와 아카데미 로고 93개를 로컬 WebP로 제공하며, 선택 후 출처를 열 수 있습니다. 국내 학교 78곳의 교표는 [봉황대기 공식 참가팀 명단](https://bonghwang.hankookilbo.com/school/)을, 해외 항목은 [개별 이미지 출처 기록](lib/amateur-marks.ts)을 참고했습니다. 해당 이미지가 없는 소속에는 기본 표식을 표시합니다.

- [요코하마스이란](https://commons.wikimedia.org/wiki/File:YokohamaSuiran_badge.jpg) · Myopia · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- [주에쓰](https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E8%B6%8A%E9%AB%98%E7%AD%89%E5%AD%A6%E6%A0%A1%E3%83%BB%E6%A0%A1%E7%AB%A0.jpg) · Rebirth10 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- [나가오카상업](https://commons.wikimedia.org/wiki/File:Nagaoka_Syougyo_High_School_Kousyo.jpg) · 新潟県立長岡商業高等学校 · [퍼블릭 도메인](https://creativecommons.org/publicdomain/mark/1.0/)

| 리그 | 구단 수 | 게임 내 정규시즌 경기 수 |
| --- | ---: | ---: |
| KBO | 10 | 144 |
| NPB | 12 | 143 |
| MLB | 30 | 162 |
| CPBL | 6 | 120 |

프로 정규시즌에는 리그 전체 구단의 경기를 계산해 순위와 포스트시즌 시드를 정합니다. 소속팀이 진출하면 첫 출전 라운드의 대진과 이전 라운드 결과가 표시됩니다. 첫 출전 라운드부터 **시리즈 진행**을 누를 때마다 한 시리즈의 결과가 공개됩니다. 소속팀이 탈락하면 남은 시리즈 결과와 우승팀이 바로 공개됩니다. 포스트시즌이 끝나면 비시즌으로 이어집니다. **포스트시즌 기록**에서는 공개된 차전별 스코어와 내 선수의 경기별·합산 기록을 볼 수 있습니다. 순위 결정전은 이 화면에서 별도 기록으로 표시하며 정규시즌·포스트시즌 개인 합계에서 제외합니다.

| 리그 | 포스트시즌 진출 및 대진 | 공식 규정 |
| --- | --- | --- |
| KBO | 상위 5팀이 진출합니다. 4위는 와일드카드에서 1승 또는 1무, 5위는 2승이 필요합니다. 승자가 준플레이오프(5전 3선승), 플레이오프(5전 3선승), 한국시리즈(7전 4선승)에서 차례로 상위 시드를 만납니다. | [KBO 포스트시즌 운영](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=12183) |
| NPB | 센트럴·퍼시픽 각 상위 3팀이 진출합니다. 2·3위 퍼스트 스테이지 승자가 1위와 파이널을 치릅니다. 파이널 1위 팀은 기본 1승을 받고, 상대가 10경기 차 이상 뒤졌거나 승률 5할 미만이면 2승을 받습니다. 양 리그 승자는 일본시리즈에서 4선승으로 우승을 가립니다. | [클라이맥스 시리즈](https://npb.jp/games/2026/info_cs.html) · [일본시리즈](https://npb.jp/nippons/2026/information.html) |
| MLB | AL·NL별 지구 우승 3팀과 와일드카드 3팀이 진출합니다. 1·2번 시드는 디비전 시리즈에 직행합니다. 와일드카드(3전), 디비전(5전), 리그 챔피언십·월드시리즈(7전)를 치릅니다. | [MLB 포스트시즌 포맷](https://www.mlb.com/news/mlb-playoff-format-faq) |
| CPBL | 전·후반기 우승팀이 다르면 두 팀 중 연간 승률이 높은 팀이 대만시리즈에 직행하고, 다른 반기 우승팀은 챌린지에서 1승을 받습니다. 두 반기를 같은 팀이 우승하면 연간 2·3위가 챌린지에서 만나고, 반기 통합 우승팀은 대만시리즈에서 1승을 받습니다. | [CPBL 리그 규정](https://cpbl.com.tw/theme/client/download/%E8%81%AF%E7%9B%9F%E8%A6%8F%E7%AB%A0.pdf) |

한 리그에서 완성한 커리어도 명예의 전당 심사 대상입니다. 리그 간 이동 기회는 능력치·나이와 게임 내 계약 제안에 따라 열립니다. 개인 타이틀과 우승, 통산 기록을 게임 내 헌액 판정에 사용합니다. 커리어 화면과 보관함에는 아마추어·프로 시즌을 통틀어 최고 OVR을 표시합니다.

경기 날짜와 정규시즌 편성, 일부 세부 동률 기준, 출전·부상·계약·등록·시상은 게임용으로 간소화했습니다. 게임 속 가상 기사와 팬 반응은 실제 보도가 아닙니다. 연봉은 UI에서 원화 만원 단위로 표시하는 게임 수치입니다.

### MLB 이적 오퍼

NPB·KBO·CPBL에서 MLB 오퍼를 받으려면 포스팅 또는 FA 자격을 갖추고, 시즌 종료 시 만 38세 이하이면서 OVR 72 이상이어야 합니다. 최근 프로 3시즌 중 가장 최근 시즌을 포함해 최소 2시즌을 현재 리그에서 뛰며 아래 정규시즌 성적 기준을 충족해야 합니다.

| 소속 리그 | 타자 OPS | 선발 ERA | 중계·마무리 ERA |
| --- | ---: | ---: | ---: |
| NPB | 1.000 이상 | 2.50 이하 | 2.25 이하 |
| KBO | 1.050 이상 | 2.30 이하 | 2.05 이하 |
| CPBL | 1.100 이상 | 2.10 이하 | 1.85 이하 |

타자는 리그 경기 수의 2.8배 이상 타석에 들어서야 합니다. 투수는 WHIP 1.10 이하를 기록하고, 선발은 리그 경기 수의 2.7배 이상, 중계·마무리는 0.9배 이상의 아웃을 잡아야 합니다.

조건을 충족하면 한 구단이 제안합니다. 최근 3시즌 모두 기준을 충족하면 한 구단이 더 제안하고, 기준을 충족한 시즌에 MVP나 개인 기록 타이틀 등 신인왕을 제외한 리그 개인상을 받았다면 한 구단이 더 제안합니다.

## 엔진과 기록

- 커리어에 저장된 32비트 난수 상태로 시즌을 계산합니다. 같은 커리어 상태와 선택은 같은 결과를 만듭니다.
- 안타·장타·삼진·볼넷·득점 등은 타석과 주자 이동 사건에서 누적합니다.
- 투구 이닝은 소수 대신 아웃 수 정수로 저장합니다. 화면의 `5.2`는 5와 2/3이닝입니다.
- 비율 기록은 누적 기록에서 계산합니다. 타석 수와 안타·홈런, 경기와 시즌 합계의 일관성을 검증합니다.
- 성장에는 나이·남은 잠재력·육성·출전·건강과 시즌 운영을 반영합니다.
- 기본 성장 계수는 26~30세 `0.07`, 31~32세 `0.065`, 33~34세 `0.05`, 35세 이후 `0.025`로 내려갑니다. 프로 정규시즌에 출전량과 성적 기준을 충족하면 남은 잠재력에 비례하는 성장 보너스를 받습니다. NPB·KBO·CPBL은 위의 MLB 이적 성적 기준을 사용하고, MLB는 OPS 0.950 이상 또는 선발 ERA 2.65 이하·중계 ERA 2.40 이하와 WHIP 1.10 이하를 역할에 맞게 적용합니다. 잠재력이 98 이상이면 압도적인 시즌의 성장 보너스가 한 단계 더 커집니다.
- 40세 시즌을 마친 프로 선수에게는 다음 시즌 계약 제안이 오지 않습니다. 비시즌 화면에서 **은퇴하기**를 선택하면 선수 생활을 마무리합니다.

### 트로피 캐비닛

리그별로 같은 타이틀의 트로피를 겹쳐 표시합니다. 묶음을 누르면 아래에 타이틀명과 수상 연도가 최신순으로 펼쳐집니다.

**정규시즌 우승**은 기존 시리즈 트로피 이미지로, **포스트시즌 우승**은 우승반지로 표시합니다. 게임에서는 KBO 1위, NPB 센트럴·퍼시픽 각 1위, MLB 각 지구 우승, CPBL 전·후반기를 합친 연간 1위를 정규시즌 우승으로 집계합니다. 리그 순위가 저장된 시즌에도 적용합니다. 기존 `리그 우승` 수상 기록은 포스트시즌 우승에 포함됩니다.

수상 타이틀과 리그에 맞춰 대표적인 실물 형태와 소재를 참고한 3D 렌더를 사용합니다. 투명 배경의 WebP 27종을 `public/award-trophies-3d/`에 저장합니다. 공통 형태의 기록상은 리그별 아이콘을 공유합니다. 실물 기준을 확인하지 못했거나 게임에서 만든 상은 게임용 메달로 표현합니다.

- KBO 우승반지는 LG 트윈스 2023년 반지의 루비 테두리와 트로피 장식을 참고했습니다. [LG 전시](https://www.lg.co.kr/media/release/27455) · [우승반지 수여 사진](https://www.newsis.com/view/?id=NISI20240323_0020277514&pc_view=1) · [MVP·신인상](https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=515169) · [기록상](https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=515179) · [골든글러브 제작사](https://myfacestory.net/product/detail.html?cate_no=133&display_group=1&product_no=1272)
- NPB 우승반지는 소프트뱅크 호크스 2011년 반지의 화이트골드와 노란 시트린을 참고했습니다. [반지 제작사](https://philip-collegering.com/japan_championrings/) · [NPB 시상식](https://npb.jp/news/detail/20251126_02.html) · [미쓰이 골든글러브 제작](https://mgg.mitsuipr.com/report/2012/hyosho.html)
- MLB 우승반지는 LA 다저스의 2024년 반지를 참고한 금색 바탕에, 우승 당시 구단의 공식 로고와 대표색을 입힙니다. [Jostens 우승반지](https://www.jostens.com/about/press-center/jostens-honors-the-los-angeles-dodgers-and-their-eighth-world-series-victory-with-a-spectacular-ring) · [MLB MVP 시상식](https://www.mlb.com/video/shohei-ohtani-receives-al-mvp) · [사이영상 시상](https://www.mlb.com/news/sandy-alcantara-receives-official-2023-nl-cy-young-award) · [신인왕 상패](https://x.com/baseballhall/status/1855325795557797940) · [Rawlings 골드글러브](https://www.prnewswire.com/news-releases/2022-rawlings-gold-glove-award-winners-revealed-301665447.html) · [타격왕](https://www.mlb.com/news/tony-gwynn-rod-carew-worthy-of-new-honors-c189734278) · [최우수 불펜](https://www.mlb.com/press-release/press-release-emmanuel-clase-edwin-diaz-earn-the-2022-rivera-and-hoffman-awards)
- MLB 행크 애런상 트로피는 실물의 나무 배트, 금속 리본, 화강석과 체리우드 받침을 참고했습니다. [행크 애런상 제작사](https://www.fineawards.com/custom-award-ideas/custom-crystal-awards-gallery/2632-mlbs-hank-aaron-award)
- MLB 실버슬러거 트로피는 실물의 은색 배트와 검은 받침을 참고했습니다. [실버슬러거 시상식](https://www.mlb.com/dodgers/video/dodgers-presented-with-2025-silver-slugger-awards)
- CPBL 우승반지는 웨이취안 드래곤스 2023년 반지의 붉은 W 장식을 참고했습니다. [CPBL 증정식](https://www.youtube.com/watch?v=Qo_ioGG9IFc) · [우승반지 실물 사진](https://tsna.com/article/85568) · [개인상 전시 사진](https://tccho.wingzero.tw/?p=2099) · [CPBL 골든글러브 공개](https://cpbl.com.tw/xmdoc/cont?sid=0L132507024067806309)

## 저장

진행 상황은 플레이 중인 브라우저의 localStorage에 자동 저장합니다. 설정에서 JSON 파일로 저장하거나 파일을 불러와 다른 기기로 옮길 수 있습니다. 브라우저 데이터 삭제와 저장 공간 제한에 대비해 중요한 커리어는 파일로 보관하세요.

다른 선수로 바꾸거나 은퇴하면 명예의 전당에 커리어 기록을 자동으로 보관합니다. **나의 야구 인생들**의 선수 카드를 누르면 아마추어·프로 시즌과 경기별 성적, 트로피 캐비닛을 확인할 수 있습니다. 상세 기록은 같은 브라우저의 IndexedDB에 저장합니다. 요약 데이터만 저장된 이전 커리어의 카드는 남아 있는 요약을 표시합니다.

현재 버전에는 계정 간 클라우드 동기화나 공개 온라인 랭킹이 없습니다. 저장 파일은 형식·숫자 범위·구단·시즌 합계와 경기별 기록을 확인한 뒤 읽습니다. 직접 수정한 클라이언트 기록을 공인 성적으로 인증하는 시스템은 아닙니다.

## 소스 구조

- `app/page.tsx`: 게임 화면과 커리어 상태 연결
- `app/globals.css`: 반응형 게임 디자인
- `components/`: 선수 생성과 공통 UI
- `lib/game-types.ts`: 선수·기록·시즌·계약 타입
- `lib/game.ts`: 경기·성장·계약·은퇴·저장 검증 엔진
- `lib/pro-postseason.ts`: 프로 리그별 시드 배정, 시리즈 편성 및 진출 규칙
- `lib/amateur.ts`: 시작 국가 규칙과 고교 야구부·아카데미 목록 및 출처
- `lib/amateur-competitions.ts`: 아마추어 대회 일정과 대학 대회 진출 규칙
- `lib/leagues.ts`: 네 리그와 구단 데이터, 공식 데이터 출처
- `public/`: 오리지널 SVG 야구장·선수 일러스트와 아이콘

게임의 프로 구단 58곳에는 공식 로고를 사용합니다. 이미지 출처는 [KBO](https://www.koreabaseball.com/), [NPB 구단 안내](https://npb.jp/teams/), [닛폰햄 구단 공식 로고 공개](https://www.fighters.co.jp/news/detail/00003761.html), [MLB 구단 안내](https://www.mlb.com/team), [CPBL 공식 기록 사이트](https://stats.cpbl.com.tw/players?playerName=CSPL)입니다. 구단·리그 명칭과 교표·로고의 권리는 각 권리자에게 있습니다.
