// 게임 수치와 스테이지 데이터. 밸런스를 바꾸려면 이 파일만 고치면 됩니다.
const TW = 48, COLS = 30, ROWS = 18, W = TW * COLS, H = TW * ROWS;

// 광물 7단계: atk = 공격력 배율, spd = 공격 속도 배율, tw = 타워 위력 배율, hp = 캐는 데 필요한 힘
const TIERS = [
  { n: '나무', c: '#b87b42', d: '#7b4a24', l: '#e6b075', atk: 1, spd: 1, tw: 1, hp: 3, trait: '활력', td: '처치하면 체력 3 회복' },
  { n: '돌', c: '#8f959c', d: '#5c626b', l: '#c5cad0', atk: 1.55, spd: 0.9, tw: 1.5, hp: 4, trait: '묵직함', td: '적을 뒤로 밀어냄' },
  { n: '구리', c: '#d9783f', d: '#96451f', l: '#ffb07c', atk: 1.95, spd: 1.12, tw: 2.3, hp: 5.5, trait: '감전', td: '20% 확률로 주변에 번개' },
  { n: '철', c: '#b9c6d6', d: '#6d7d92', l: '#f1f6fc', atk: 3.2, spd: 1, tw: 3.5, hp: 7.5, trait: '방어 파괴', td: '적의 방어력 무시' },
  { n: '다이아몬드', c: '#4fd8ea', d: '#1f8fae', l: '#d2fbff', atk: 4.5, spd: 1.18, tw: 5.4, hp: 10, trait: '예리함', td: '치명타 확률 +15%' },
  { n: '아다만티움', c: '#3fc07f', d: '#1b6e4c', l: '#b2ffd6', atk: 7.8, spd: 0.95, tw: 8.4, hp: 13, trait: '분쇄', td: '12% 확률로 0.8초 기절' },
  { n: '공허석', c: '#8a4be0', d: '#3f1a7c', l: '#dfbcff', atk: 10, spd: 1.28, tw: 13, hp: 17, trait: '흡수', td: '피해의 3% 흡혈, 12% 공허 폭발' },
];

// 무기 5종: arc = 휘두르는 각도(도), cost = 재료 개수
const WEAPONS = {
  dagger: { n: '단검', atk: 9, rate: 3.8, range: 66, arc: 90, crit: 0.25, cost: 8, d: '아주 빠른 연타, 치명타 특화', skill: '그림자 난무', sd: '돌진하며 8연속 베기' },
  sword: { n: '장검', atk: 22, rate: 2, range: 88, arc: 130, crit: 0.12, cost: 10, d: '넓게 베는 균형형', skill: '회전 베기', sd: '돌면서 주변을 4번 베기' },
  spear: { n: '창', atk: 31, rate: 1.55, range: 140, arc: 34, crit: 0.12, cost: 10, d: '멀리서 한 줄을 꿰뚫음', skill: '꿰뚫는 돌진', sd: '일직선으로 돌진하며 큰 피해' },
  axe: { n: '도끼', atk: 62, rate: 0.95, range: 90, arc: 170, crit: 0.1, cost: 12, d: '느리지만 한 방이 강력', skill: '대지 강타', sd: '주변 적에게 큰 피해와 기절' },
  bow: { n: '활', atk: 31, rate: 1.6, range: 430, arc: 0, crit: 0.15, cost: 9, d: '멀리서 한 명씩 맞히는 원거리', skill: '화살비', sd: '한 곳에 화살을 쏟아부음' },
};

// 단조 등급: min = 필요한 점수
const GRADES = [
  { n: '일반', c: '#c9c2c6', m: 1, min: 0 },
  { n: '고급', c: '#6fdc8c', m: 1.15, min: 48 },
  { n: '희귀', c: '#5cb8ff', m: 1.32, min: 66 },
  { n: '영웅', c: '#d08bff', m: 1.52, min: 82 },
  { n: '전설', c: '#ffc83d', m: 1.8, min: 100 },
  { n: '신화', c: '#ff5a7a', m: 2.15, min: 999 },
];
// 방어구 3부위: v = 재료 단계별 효과, cost = 재료 개수
const ARMORS = {
  helm: { n: '투구', v: [12, 22, 35, 52, 75, 105, 145], cost: 6, d: '최대 체력 증가', f: v => '최대 체력 +' + Math.round(v) },
  chest: { n: '갑옷', v: [10, 18, 28, 42, 60, 82, 110], cost: 10, d: '받는 피해 감소', f: v => '받는 피해 -' + Math.round(v / (100 + v) * 100) + '%' },
  boots: { n: '신발', v: [3, 5, 7, 9, 11, 13, 16], cost: 7, d: '이동 속도 증가', f: v => '이동 속도 +' + Math.round(v) + '%' },
};
// 설계도는 스테이지마다 새로 삼. 값은 뒤 스테이지일수록 PRICE 배율로 오름. FEE = 티어를 올릴 때 드는 제작비
const BP = { dagger: 0, sword: 100, spear: 160, axe: 230, bow: 300, boots: 80, helm: 100, chest: 130 }, PRICE = i => 1 + 0.25 * i, FEE = [0, 5, 10, 18, 30, 45, 65];
const OLD_BP = { w: [15, 60, 130, 270, 550, 1100, 2000], a: [15, 45, 95, 190, 380, 750, 1400] }; // 예전 티어별 설계도 값(환불 계산용)
// 숙련도: 직접 처치로 쌓이고 단계마다 공격력 +4%. 타워 영구 강화: 단계마다 위력 +6%
const MAST = { max: 10, up: 0.04, need: l => 25 * l * (l + 1) }, TUP = { max: 10, up: 0.06, cost: (k, l) => Math.round((60 + TOWERS[k].price * 0.15) * Math.pow(1.4, l) / 5) * 5 };
// 적 체력: 스테이지 i 의 첫 웨이브와 마지막 웨이브 값 사이를 일정 비율로 증가
const HP = { a: i => 36 * Math.pow(1.22, i), z: i => 80 * Math.pow(1.46, i) * (1 + 0.5 * Math.sin(Math.PI * i / 9)) * [1, 1, 1, 1, 1, 1, 0.85, 0.9, 0.9, 0.66][i] };
const PAR = i => [140, 210, 240, 280, 320, 320, 340, 370, 460, 480][i]; // 시간 별 기준(초)
const PICK = { ore: p => 6 + p * 2, gold: p => 15 + p * 15 }; // 곡괭이: 지금 단계 p 에서 다음 단계로 갈 때 드는 광물과 골드(PRICE 배율 적용)
const V3_BP = { sword: 120, spear: 220, axe: 350, bow: 500, boots: 150, helm: 200, chest: 300, cannon: 60, ice: 110, drill: 150, zap: 280, laser: 650 }; // 예전에 산 설계도 환불용
const ENH = [1, 0.95, 0.85, 0.75, 0.65, 0.55, 0.45, 0.4, 0.35, 0.3]; // 강화 성공 확률

const TOWERS = {
  arrow: { n: '화살탑', dmg: 11, rate: 1.3, range: 175, cost: 10, from: 1, d: '빠른 단일 공격. 하늘 적도 맞힘', price: 0 },
  cannon: { n: '대포탑', dmg: 24, rate: 0.55, range: 155, splash: 62, cost: 16, from: 1, ground: 1, pierce: 1, d: '폭발 피해, 방어 무시. 하늘 적은 못 맞힘', price: 60 },
  ice: { n: '얼음탑', dmg: 6, rate: 1, range: 140, splash: 55, cost: 14, from: 2, d: '적을 45% 느리게', price: 80 },
  drill: { n: '채굴기', dmg: 0, rate: 0.3, range: 0, cost: 14, from: 3, d: '광물을 자동으로 캠', price: 90 },
  zap: { n: '번개탑', dmg: 15, rate: 0.9, range: 160, cost: 20, from: 4, d: '최대 4마리에게 번지는 번개', price: 160 },
  laser: { n: '수정탑', dmg: 4.2, rate: 6, range: 195, cost: 26, from: 6, pierce: 1, d: '오래 쏠수록 강해짐. 보스 사냥꾼', price: 280 },
};

const KINDS = {
  norm: { hp: 1, spd: 1, core: 1 },
  fast: { hp: 0.6, spd: 1.65, core: 1 },
  tank: { hp: 2.8, spd: 0.62, core: 3, armor: 0.4 },
  fly: { hp: 0.8, spd: 1.15, core: 1, fly: 1 },
  heal: { hp: 1.4, spd: 0.85, core: 1, heal: 1 },
  split: { hp: 1.3, spd: 0.9, core: 1, split: 1 },
};

const mob = (n, k, shape, c, d, r = 15) => ({ n, k, shape, c, d, r });
const STAGES = [
  { n: '바람 초원', th: 'meadow', g: ['#7cc24f', '#6bb142', '#8fd062'], p: ['#dcb877', '#b98f50'], waves: 6, ore: [6, 4], gim: null, gd: '기본을 익히는 곳',
    path: [[[-1, 8], [8, 8], [8, 3], [16, 3], [16, 12], [25, 12]]],
    mobs: [mob('초록 슬라임', 'norm', 'blob', '#58d68a', '#2b9a5a'), mob('들쥐', 'fast', 'beast', '#b08968', '#6f4e37', 12), mob('고블린', 'norm', 'biped', '#8bc34a', '#4c7a1f')],
    boss: { n: '킹 슬라임', shape: 'blob', c: '#4aa8ff', d: '#1f5fb8', crown: 1, ab: ['summon', 'slam'] } },
  { n: '속삭이는 숲', th: 'forest', g: ['#3f8a4d', '#35793f', '#4d9c58'], p: ['#a98658', '#7a5c37'], waves: 7, ore: [4, 5, 4], gim: 'heal', gd: '치유 버섯을 먹으면 체력 회복',
    path: [[[-1, 3], [6, 3], [6, 13], [13, 13], [13, 6], [20, 6], [20, 12], [26, 12]]],
    mobs: [mob('버섯병', 'norm', 'shroom', '#e8604c', '#f6e3c5'), mob('회색늑대', 'fast', 'beast', '#8d99ae', '#4a5568', 14), mob('나무정령', 'tank', 'golem', '#7a5230', '#4c9a3f', 20)],
    boss: { n: '고목 트렌트', shape: 'golem', c: '#6b4423', d: '#3f8f35', horns: 1, ab: ['summon', 'slam', 'stun'] } },
  { n: '수정 동굴', th: 'cave', g: ['#5a5470', '#4d4763', '#67607f'], p: ['#8c829c', '#393349'], waves: 8, ore: [2, 4, 6, 2], gim: 'dark', gd: '어둠 속. 타워가 불빛이 됨',
    path: [[[14, -1], [14, 4], [4, 4], [4, 10], [22, 10], [22, 4], [26, 4], [26, 14], [15, 14]]],
    mobs: [mob('해골병', 'norm', 'biped', '#ece6d6', '#8b8471'), mob('동굴박쥐', 'fly', 'bat', '#9b6fd0', '#573a86', 13), mob('동굴거미', 'fast', 'bug', '#d0524f', '#6e1f2a', 13), mob('바위골렘', 'tank', 'golem', '#9aa0aa', '#5f6672', 20)],
    boss: { n: '여왕거미', shape: 'bug', c: '#c0397a', d: '#5a1238', crown: 1, ab: ['summon', 'shots', 'stun'] } },
  { n: '모래바람 사막', th: 'desert', g: ['#ecc46d', '#e0b355', '#f4d38a'], p: ['#c98d4b', '#9a6530'], waves: 8, ore: [2, 2, 6, 5], gim: 'sand', gd: '모래폭풍이 불면 타워 사거리 감소',
    path: [[[-1, 14], [24, 14], [24, 9], [5, 9], [5, 4], [25, 4]]],
    mobs: [mob('전갈', 'norm', 'bug', '#c8642b', '#7a3010'), mob('모래도마뱀', 'fast', 'beast', '#8fae4b', '#586e24', 13), mob('독수리', 'fly', 'bat', '#8c5a3c', '#f0e0c0', 14), mob('미라', 'tank', 'biped', '#efe3c4', '#b7a67b', 19)],
    boss: { n: '전갈왕', shape: 'bug', c: '#7d2b52', d: '#3d0f26', tail: 1, crown: 1, ab: ['shots', 'slam', 'summon'] } },
  { n: '얼어붙은 설산', th: 'snow', g: ['#dcecf5', '#c9dfec', '#eef7fb'], p: ['#a9c3d6', '#7f9db5'], waves: 9, ore: [2, 1, 4, 6, 2], gim: 'ice', gd: '바닥이 미끄러움',
    path: [[[-1, 2], [10, 2], [10, 8], [3, 8], [3, 14], [17, 14], [17, 5], [25, 5], [25, 12]]],
    mobs: [mob('눈덩이 슬라임', 'split', 'blob', '#a9dcf5', '#5ea6cc'), mob('서리늑대', 'fast', 'beast', '#e8f1f8', '#7b93ad', 14), mob('눈보라 정령', 'heal', 'ghost', '#c3b8ff', '#7a6cd0'), mob('얼음골렘', 'tank', 'golem', '#7cc6e8', '#3a82a8', 20)],
    boss: { n: '예티 대왕', shape: 'golem', c: '#eef3f7', d: '#6fa8cc', horns: 1, ab: ['slam', 'stun', 'summon'] } },
  { n: '빛나는 심해', th: 'sea', g: ['#1f6a8c', '#1a5d7d', '#2a7a9c'], p: ['#d8c79a', '#8b8260'], waves: 9, ore: [1, 1, 2, 6, 5], gim: 'oxygen', gd: '산소가 줄어듦. 공기방울에서 충전',
    path: [[[30, 3], [20, 3], [20, 8], [26, 8], [26, 14], [12, 14], [12, 9], [4, 9], [4, 3], [11, 3]]],
    mobs: [mob('어인', 'norm', 'biped', '#4fc3a1', '#1f7a66'), mob('피라냐', 'fast', 'fish', '#ff7f66', '#b33a2c', 13), mob('해파리', 'fly', 'ghost', '#ff9ed2', '#c050a0', 14), mob('무쇠게', 'tank', 'bug', '#e0533d', '#8a2416', 20)],
    boss: { n: '크라켄', shape: 'blob', c: '#b04a8f', d: '#5f1b52', tent: 1, ab: ['stun', 'shots', 'slam'] } },
  { n: '분노의 화산', th: 'lava', g: ['#54343a', '#472a31', '#623f44'], p: ['#8a6a62', '#ff6a2c'], waves: 10, ore: [1, 1, 1, 4, 6, 3], gim: 'meteor', gd: '운석이 떨어진 자리에 광맥이 생김',
    path: [[[-1, 9], [5, 9], [5, 3], [13, 3], [13, 14], [21, 14], [21, 6], [26, 6]]],
    mobs: [mob('불꽃 슬라임', 'split', 'blob', '#ff8a3c', '#c23b14'), mob('임프', 'fast', 'biped', '#e8434e', '#80131f', 13), mob('화염박쥐', 'fly', 'bat', '#ffb13c', '#c03a12', 14), mob('용암골렘', 'tank', 'golem', '#6b3a35', '#ff7a2c', 21)],
    boss: { n: '화염 드래곤', shape: 'beast', c: '#d8392f', d: '#7a1017', wings: 1, horns: 1, ab: ['shots', 'slam', 'summon'] } },
  { n: '맹독의 늪', th: 'swamp', g: ['#5e6b3c', '#525e33', '#6d7b48'], p: ['#9a8558', '#5c4c2c'], waves: 10, ore: [2, 1, 1, 2, 6, 5], gim: 'swamp', gd: '독 웅덩이를 밟으면 느려지고 아픔',
    path: [[[6, -1], [6, 7], [14, 7], [14, 2], [23, 2], [23, 9], [18, 9], [18, 14], [5, 14]]],
    mobs: [mob('독개구리', 'norm', 'blob', '#b5d334', '#5e7a10'), mob('늪거미', 'fast', 'bug', '#7d5ba6', '#3c2360', 13), mob('늪 주술사', 'heal', 'biped', '#5aa08c', '#2c4f45'), mob('왕모기', 'fly', 'bat', '#a2a89a', '#d6e0d0', 13), mob('진흙괴물', 'tank', 'golem', '#6f5a3c', '#a8c03c', 21)],
    boss: { n: '히드라', shape: 'hydra', c: '#4c9a5a', d: '#1f5232', ab: ['shots', 'summon', 'slam', 'shots'] } },
  { n: '천둥의 하늘섬', th: 'sky', g: ['#8fd0a0', '#7fc291', '#a5dfb3'], p: ['#f2ead6', '#b9ad92'], waves: 11, ore: [1, 1, 1, 1, 4, 7, 2], gim: 'thunder', gd: '번개 맞은 타워는 6초간 폭주. 길이 2개!',
    path: [[[-1, 3], [8, 3], [8, 8], [14, 8], [14, 3], [21, 3], [21, 8], [26, 8]], [[-1, 14], [10, 14], [10, 12], [17, 12], [17, 15], [23, 15], [23, 8], [26, 8]]],
    mobs: [mob('하피', 'fly', 'bat', '#f5b0c8', '#fff3e0', 15), mob('번개늑대', 'fast', 'beast', '#ffe066', '#7a6bd0', 14), mob('구름정령', 'split', 'ghost', '#f4f8ff', '#9db8dd'), mob('천공기사', 'tank', 'biped', '#d8dfea', '#4a78c8', 20)],
    boss: { n: '천둥 그리핀', shape: 'beast', c: '#f0c75e', d: '#8a5a1c', wings: 1, crown: 1, ab: ['shots', 'stun', 'slam'] } },
  { n: '공허의 심연', th: 'void', g: ['#2c1a4a', '#25153f', '#382258'], p: ['#7b5fb0', '#e05cff'], waves: 12, ore: [1, 1, 1, 1, 2, 6, 6], gim: 'void', gd: '균열이 열리면 적이 순간이동',
    path: [[[-1, 2], [12, 2], [12, 6], [5, 6], [5, 13], [15, 13], [15, 9]], [[30, 2], [18, 2], [18, 6], [25, 6], [25, 11], [19, 11], [19, 9], [15, 9]]],
    mobs: [mob('공허 유령', 'norm', 'ghost', '#c77dff', '#5a189a'), mob('공허 사냥개', 'fast', 'beast', '#5b3b8c', '#ff4fd8', 14), mob('감시자의 눈', 'fly', 'eye', '#f3e9ff', '#e0218a', 14), mob('공허 사제', 'heal', 'biped', '#7a3fb0', '#2c0f4a'), mob('공허 거인', 'tank', 'golem', '#3f2a66', '#c77dff', 22)],
    boss: { n: '공허의 군주', shape: 'ghost', c: '#4a1f86', d: '#ff4fd8', horns: 1, crown: 1, ab: ['stun', 'shots', 'summon', 'slam', 'shots'] } },
];

const DIFFS = [
  { n: '쉬움', hp: 0.55, dmg: 0.6, spd: 0.95, ore: 1, d: '적 체력 55%' },
  { n: '보통', hp: 1, dmg: 1, spd: 1, ore: 1.25, d: '광물 1.25배' },
  { n: '지옥', hp: 2, dmg: 1.6, spd: 1.1, ore: 1.8, d: '적 체력 200%, 광물 1.8배' },
];

const PERKS = [
  { n: '전사의 힘', d: '내 공격력 +25%', f: p => p.atk *= 1.25 },
  { n: '빠른 손', d: '내 공격 속도 +20%', f: p => p.rate *= 1.2 },
  { n: '급소 간파', d: '치명타 확률 +15%', f: p => p.crit += 0.15 },
  { n: '광부의 혼', d: '채굴 속도 +50%', f: p => p.mine *= 1.5 },
  { n: '풍부한 광맥', d: '광물 획득 +35%', f: p => p.yield *= 1.35 },
  { n: '화약 강화', d: '모든 타워 공격력 +18%', f: p => p.tdmg *= 1.18 },
  { n: '과부하', d: '모든 타워 공격 속도 +15%', f: p => p.trate *= 1.15 },
  { n: '망원경', d: '모든 타워 사거리 +12%', f: p => p.trange *= 1.12 },
  { n: '바람 신발', d: '이동 속도 +18%', f: p => p.move *= 1.18 },
  { n: '강철 심장', d: '최대 체력 +50, 모두 회복', f: (p, g) => { g.P.bonus += 50; g.P.max += 50; g.P.hp = g.P.max; } },
  { n: '기술 연마', d: '필살기 대기시간 -30%', f: p => p.cd *= 0.7 },
  { n: '기지 수리', d: '기지 체력 +5', f: (p, g) => { g.core = Math.min(g.coreMax, g.core + 5); } },
  { n: '할인 건설', d: '타워 비용 -15%', f: p => p.cost *= 0.85 },
];
