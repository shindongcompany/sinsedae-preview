// 시공 사례 — 광고주에게 받은 현장 사진으로 채웁니다 (블로그 글과 별개)
// 사진은 img/cases/ 폴더에 넣고 경로를 적습니다. 첫 번째 사진이 목록 대표 사진이 됩니다.
// service 값: 기와 · 징크 · 칼라강판 · 옥상방수 · 빗물받이 · 외벽 (필터 버튼과 같아야 함, 사례가 없는 버튼은 자동으로 숨김)
//   기와 = 한식 기와형 강판·기와형 칼라강판 / 칼라강판 = 평판·골강판 지붕
// region 값: 양주 · 동두천 · 일산 · 포천 · 연천 · 그 밖의 지역 이름 (그 밖의 지역은 '그 밖의 지역' 필터로 묶임)
// material(자재) 값: 칼라강판 · 징크250 · 루버징크 · 지붕판넬 (자재 필터 버튼과 같아야 함). 카드와 상세에 크게 표시됩니다.
// client(발주처)는 공개해도 된다고 확인된 현장만 적습니다. period(공사 기간)는 확인되면 적습니다. 비어 있으면 화면에 나오지 않습니다.
const C = (slug, names) => names.map((n) => `img/cases/${slug}-${n}.jpg`);
window.CASES = [
  { title: '김포 신고창양수장 노후 지붕개선 공사', service: '징크', region: '김포', period: '', client: '한국농어촌공사', material: '징크250',
    photos: C('gimpo', ['after', 'before', 'frame-1', 'frame-2', 'finish-1', 'finish-2']),
    note: '낡은 금속 지붕 위에 새 철골 틀을 깔고, 크레인으로 지붕재를 올려 새 지붕으로 덮었습니다. 시공 전 → 작업 중 → 완성 순서로 넘겨 보세요.' },
  { title: '동두천 상패동 빌딩 외벽 루버징크 리모델링 현장', service: '외벽', region: '동두천', period: '', material: '루버징크',
    photos: C('sangpae', ['after', 'before', 'ing-1', 'after-2', 'before-2', 'ba-after']),
    note: '파란색이던 상가 건물 외벽을 갈색 루버징크로 덮어 새로 단장했습니다. 작업 중 사진에서 바뀌기 전과 후를 한눈에 볼 수 있습니다.' },
  { title: '동두천 생연동 빌라현장', service: '칼라강판', region: '동두천', period: '', material: '칼라강판',
    photos: C('saengyeon', ['after', 'before', 'before-2', 'after-2', 'after-3']),
    note: '평평한 옥상이던 빌라 위에 경사 지붕을 올리고, 파란 칼라강판으로 덮었습니다. 드론으로 찍은 시공 전·후 사진입니다.' },
  { title: '연천 군남 LH노후주택 수리지원 현장', service: '기와', region: '연천', period: '', material: '칼라강판',
    photos: C('gunnam', ['after', 'before', 'frame-1', 'frame-2', 'frame-3', 'after-2']),
    note: '낡은 지붕을 걷어 내고 서까래와 합판을 새로 깐 뒤, 검은 기와형 강판으로 덮었습니다. 처마 끝 장식까지 마감했습니다.' },
  { title: '연천 미산면 단독주택 옥상 지붕징크판넬공사', service: '징크', region: '연천', period: '', material: '지붕판넬',
    photos: C('misan', ['after', 'before', 'frame-1', 'frame-2', 'after-2', 'after-3']),
    note: '평평한 옥상 위에 철골로 틀을 세우고, 징크판넬로 경사 지붕을 덮었습니다.' },
  { title: '연천 신서면 현장 지붕판넬공사', service: '칼라강판', region: '연천', period: '', material: '지붕판넬',
    photos: C('sinseo', ['after', 'before', 'frame-1', 'after-2', 'after-3', 'after-4']),
    note: '평평한 옥상 위에 철골 틀을 세우고, 짙은 회색 지붕판넬로 새 지붕을 덮었습니다. 드론으로 찍은 시공 전·중·후 사진입니다.' },
  { title: '연천 청산면 단독주택 처마차양 달아내기 지붕판넬공사', service: '칼라강판', region: '연천', period: '', material: '지붕판넬',
    photos: C('cheongsan', ['after', 'after-2', 'ing-1', 'before', 'before-2']),
    note: '집 옆 마당에 철골 기둥을 세워 처마를 달아내고, 지붕판넬로 차양 지붕을 덮었습니다.' },
  { title: '양주 봉암리 한옥 기와형 강판 지붕', service: '기와', region: '양주', period: '', material: '칼라강판',
    photos: C('yangju', ['after', 'before', 'frame-1', 'frame-2', 'finish-1', 'finish-2']),
    note: '내려앉기 시작한 한옥 기와 지붕을 걷어 내고, 목재로 지붕 틀을 새로 짠 뒤 한식 기와형 강판으로 덮었습니다. 처마 끝 장식까지 한옥 모양 그대로 살렸습니다.' },
  { title: '포천 송우리 빌라 기와형 강판 지붕', service: '기와', region: '포천', period: '', material: '칼라강판',
    photos: C('pocheon', ['after', 'before', 'frame-1', 'frame-2', 'finish-1', 'finish-2']),
    note: '4층 빌라의 낡은 지붕 위에 각재로 틀을 잡고, 빨간 기와형 강판으로 새로 덮었습니다. 드론으로 찍은 시공 전·중·후 사진입니다.' },
  { title: '동두천 단독주택 기와형 강판 지붕', service: '기와', region: '동두천', period: '', material: '칼라강판',
    photos: ['img/cases/dongducheon-ba-after.jpg', 'img/cases/dongducheon-ba-before.jpg', 'img/cases/dongducheon-frame-1.jpg', 'img/cases/dongducheon-frame-2.jpg', 'img/cases/dongducheon-frame-3.jpg', 'img/cases/dongducheon-finish-1.jpg'],
    note: '낡은 지붕 위에 목재로 새 틀을 짜고, 기와 모양 칼라강판으로 덮었습니다. 시공 전 → 틀 작업 → 마감 순서로 사진을 넘겨 보세요.' },
  { title: '연천 단층 주택 기와형 강판 지붕', service: '기와', region: '연천', period: '', material: '칼라강판',
    photos: C('yeoncheon-b', ['after', 'before', 'finish-1', 'finish-2', 'finish-3']),
    note: '방수포를 덮어 두었던 단층 주택 지붕을 녹색 기와형 강판으로 새로 덮고, 용마루와 처마 끝 장식까지 마감했습니다.' },
  { title: '연천 단층 건물 칼라강판 지붕', service: '칼라강판', region: '연천', period: '', material: '칼라강판',
    photos: C('yeoncheon-a', ['after', 'before', 'frame-1', 'frame-2']),
    note: '파란 방수포로 덮여 있던 지붕 위에 각재로 틀을 잡고, 녹색 칼라강판으로 덮었습니다. 출입구 위 작은 지붕까지 함께 바꿨습니다.' },
  { title: '철원 동송 건물 골강판 지붕 교체', service: '칼라강판', region: '철원', period: '', material: '칼라강판',
    photos: C('cheorwon', ['after', 'before', 'frame-1', 'posco', 'sheet']),
    note: '빛바랜 강판 지붕 위에 각재를 대고, 포스코 정품 골강판으로 새로 덮었습니다. 양옆 벽면도 같은 색으로 맞췄습니다.' },
  { title: '인천 제물포 빌라 평지붕 위 경사 지붕', service: '기와', region: '인천', period: '', material: '칼라강판',
    photos: C('incheon', ['after', 'before', 'finish-1', 'finish-2', 'finish-3', 'finish-4']),
    note: '물이 고이기 쉬운 평평한 옥상 위에 경사 지붕을 새로 올리고, 갈색 기와형 강판으로 덮었습니다.' },
];
