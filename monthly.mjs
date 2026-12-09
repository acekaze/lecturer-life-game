const situations = [
  { id: 'first-try', title: '처음 쓰는 사람도 실습할 수 있을까?', client: '중견기업 신입교육팀', constraint: '참가자 대부분이 처음 해봅니다. 강의 중 직접 만든 결과물이 필요합니다.', minutes: 120, fee: 105, fit: 'practice' },
  { id: 'short-slot', title: '60분으로 줄어든 교육', client: '기업 점심 특강 담당자', constraint: '실제 교육 시간은 60분입니다. 툴 설치나 긴 실습 없이 한 가지 행동을 가져가야 합니다.', minutes: 60, fee: 82, fit: 'demo' },
  { id: 'mixed-level', title: '경험이 다른 참가자가 함께 온다', client: '두 직급을 합반한 운영팀', constraint: '처음 하는 사람과 업무에서 써 본 사람이 함께 옵니다. 같은 목표로 두 수준의 과제가 필요합니다.', minutes: 120, fee: 115, fit: 'practice' },
  { id: 'shared-room', title: '실습 장비가 모자라는 현장', client: '지역 기업 교류회 운영팀', constraint: '개인별 장비를 쓰기 어렵습니다. 사례를 시연하고 종이나 말로 적용을 확인합니다.', minutes: 90, fee: 70, fit: 'demo' },
  { id: 'transfer', title: '교육 뒤 현업 적용을 묻는 담당자', client: '직무 재교육 담당자', constraint: '수강생이 다음 날 업무에 쓸 산출물을 완성해야 합니다. 담당자가 제출 결과를 받길 원합니다.', minutes: 120, fee: 120, fit: 'practice' },
  { id: 'preview', title: '본과정에 앞서 시범 강의를 본다', client: '신규 교육과정 기획팀', constraint: '본과정 검토 전에 60분 시범 강의를 원합니다. 방법 하나를 보여주고 적합성을 확인합니다.', minutes: 60, fee: 90, fit: 'demo' },
  { id: 'handover', title: '교대 근무자에게 결과를 인계해야 한다', client: '교대 근무 교육 담당자', constraint: '다음 근무조가 강의에 오지 못합니다. 참석자가 교육 결과를 정리해 다른 조에 넘길 수 있어야 합니다.', minutes: 120, fee: 112, fit: 'practice' },
  { id: 'late-start', title: '앞 행사가 밀려 시간이 줄었다', client: '연수 운영 담당자', constraint: '이전 행사가 늦어져 60분만 비었습니다. 교육 내용을 한 가지로 좁혀 마무리해 주세요.', minutes: 60, fee: 85, fit: 'demo' },
  { id: 'two-teams', title: '두 부서에서 쓰는 말이 서로 다르다', client: '부서 공동교육 추진팀', constraint: '같은 내용을 두 부서가 다른 표현으로 쓰고 있습니다. 서로의 사례와 결과를 비교할 시간이 필요합니다.', minutes: 120, fee: 118, fit: 'practice' },
  { id: 'privacy', title: '실제 업무 자료를 수업에 쓸 수 없다', client: '사내교육 자료 검토 담당자', constraint: '실제 고객이나 내부 수치를 공유할 수 없습니다. 배포한 가상 자료만으로 핵심 방법을 보여주세요.', minutes: 90, fee: 88, fit: 'demo' },
  { id: 'supervisor', title: '상사가 실습 결과를 이어서 확인한다', client: '현장 리더 교육 담당자', constraint: '리더가 다음 주 교육 효과를 확인합니다. 무엇을 어떻게 관찰하면 되는지 수강생과 합의해 주세요.', minutes: 120, fee: 125, fit: 'practice' },
  { id: 'remote', title: '온라인과 현장 참가자가 한자리에 모인다', client: '지사 통합교육 운영팀', constraint: '지사 참가자는 화면만 볼 수 있습니다. 별도 앱 설치 없이 현장과 지사 모두 참여할 짧은 과제가 필요합니다.', minutes: 60, fee: 95, fit: 'demo' },
];

export function scenarioFor(month, existing) {
  // Saved plans from earlier builds used the first six scenarios.
  if (existing && !existing.scenario) return situations[(month - 1) % 6];
  return situations.find(({ id }) => id === existing?.scenario) ?? situations[(month - 1) % situations.length];
}

const maxima = {
  course: { title: 55, objective: 130, opening: 160, activity: 210, review: 160 },
  exercise: { setup: 220, task: 180, deliverable: 135, criteria: 180, debrief: 130 },
  inquiry: { client: 45, audience: 65, message: 215, concern: 150 },
};

function normalizeBrief(data) {
  const result = {};
  for (const [group, keys] of Object.entries(maxima)) {
    if (!data?.[group] || typeof data[group] !== 'object' || Array.isArray(data[group])) return null;
    result[group] = {};
    for (const [key, max] of Object.entries(keys)) {
      const raw = data[group][key];
      if (typeof raw !== 'string' || raw.length > max * 5) return null;
      const value = raw.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!value || /https?:\/\/|```/i.test(value)) return null;
      if (value.length <= max) result[group][key] = value;
      else {
        const clipped = value.slice(0, max - 1);
        const sentence = Math.max(clipped.lastIndexOf('. '), clipped.lastIndexOf('? '), clipped.lastIndexOf('! '));
        const word = clipped.lastIndexOf(' ');
        result[group][key] = sentence > max * .55 ? clipped.slice(0, sentence + 1) : `${word > max * .7 ? clipped.slice(0, word) : clipped}…`;
      }
    }
  }
  return result;
}

const cases = {
  communication: [
    ['마감 변경', '확인이 늦어져 오늘 마감을 지키기 어려운 업무', '담당자에게 상황을 알리고 필요한 답을 요청합니다.', '결론·이유·요청을 담은 세 문장', '듣는 사람이 결론과 요청을 다시 말할 수 있는가?'],
    ['회의 인계', '회의에는 동의했지만 다음 담당자와 마감 시간이 빠진 기록', '결정·담당자·기한을 한 줄씩 적어 다른 조에 넘깁니다.', '회의 결정 기록', '회의에 없던 사람이 다음에 무엇을 할지 알 수 있는가?'],
    ['불만 응대', '같은 질문을 두 부서에 반복해서 한 거래처의 메시지', '되묻기 싫었던 이유를 확인하고 한 번에 답할 범위를 정합니다.', '첫 답장과 인계 메모', '확인된 사실과 아직 답하지 못한 부분이 분명한가?'],
    ['평가 면담', '평가자와 직원이 각자 다르게 기억하는 업무 사례', '평가 용어를 관찰할 수 있었던 행동으로 바꿔 말합니다.', '사례와 다음 행동을 담은 면담 문장', '평가한 성격 대신 재현할 수 있는 행동을 설명했는가?'],
    ['요청 협의', '팀마다 다른 이유로 같은 담당자에게 급한 요청을 보낸 날', '요청의 근거와 실제 마감 시점을 물어 우선순위를 합의합니다.', '우선순위와 조정 요청', '요청을 받아준 범위와 못 받아준 범위를 상대가 구별할 수 있는가?'],
  ],
  tools: [
    ['업무 목록 정리', '누락과 중복이 있는 가상 업무 목록', '누락 표시와 중복 처리 규칙을 적용하고 이전 결과와 비교합니다.', '정리 전후를 비교한 업무 목록', '누락 처리 방법과 중복의 판단 이유를 설명할 수 있는가?'],
    ['견적 비교', '통화 단위와 수량을 다르게 적은 가상 견적서 세 장', '비교 단위를 맞춘 뒤 추가로 확인해야 할 비용을 표시합니다.', '같은 단위로 정리한 비교표', '기본 가격과 추가 비용을 섞지 않았는가?'],
    ['인계용 보고서', '보고용 요약은 있지만 다른 조가 만들 수 없는 집계 예제', '사용한 데이터, 작업 순서와 확인할 값을 적고 짝이 재현하게 합니다.', '재현 순서와 검증값', '처음 본 사람이 같은 결과를 다시 만들었는가?'],
    ['오류 찾기', '한 입력이 바뀌자 결과가 여러 곳에서 틀어진 작업 예제', '어느 단계에서 차이가 시작됐는지 찾고 최소한으로 수정합니다.', '오류 위치와 수정 전후 결과', '결과만 바꾸지 않고 오류가 생긴 경로도 설명했는가?'],
    ['대시보드 고르기', '목표에 맞지 않는 지표가 섞인 팀 현황판', '담당자가 이번 주에 판단할 한 가지에 맞춰 지표를 골라봅니다.', '핵심 지표와 제외한 이유', '그 지표를 보고 어떤 행동을 바꿀 수 있는지 답할 수 있는가?'],
  ],
  culture: [
    ['재료 선택', '처음 보는 재료 세 가지와 제한된 예산을 적은 카드', '사용할 장소에 맞춰 재료를 고르고 남은 재료로 작은 샘플을 만듭니다.', '선택한 방법과 샘플', '제약을 지켰고 선택의 이유를 설명할 수 있는가?'],
    ['작품 전달', '완성한 작업을 다음 모임 참가자가 이어서 관리해야 하는 상황', '작품을 인계하며 처음 할 일과 피해야 할 행동을 적습니다.', '작품과 관리 메모', '메모만 보고 다음 사람이 준비할 수 있는가?'],
    ['도구 공유', '두 사람이 하나의 도구를 써야 하는 실습 테이블', '작업을 나눠 진행한 뒤 진행 순서와 결과를 비교합니다.', '교대 방식과 완성 샘플', '한 사람이 기다리기만 하는 시간이 줄었는가?'],
    ['재료 대체', '주문한 재료 하나가 빠진 가상의 준비 상자', '대체재로 같은 목적을 달성하고 무엇이 달라지는지 확인합니다.', '대체한 샘플과 설명', '원래 목표에 가까운 부분과 달라진 부분을 함께 적었는가?'],
    ['시간 줄이기', '실습을 마칠 시간은 줄었지만 꼭 남겨야 할 부분이 있는 과제', '완성에 꼭 필요한 작업 하나를 고르고 나머지는 다음 과제로 남깁니다.', '시간 안에 만든 기본 결과물', '필수 결과와 별도 연습을 구분했는가?'],
  ],
};

const exerciseEnds = [
  '끝나면 같은 조가 첫 결과를 확인합니다.', '설명을 듣고 첫 결과 한 가지만 체크합니다.',
  '기본을 마친 사람은 자기 업무 조건도 하나 바꿔봅니다.', '필요한 내용은 종이나 말로 정리합니다.',
  '다음 업무에서 적용할 시점을 끝에 적습니다.', '첫 시도를 보고 다음 차시에서 살필 점을 남깁니다.',
  '결과를 인계받을 사람이 다시 읽고 질문 하나를 적습니다.', '남은 시간에 꼭 확인할 결과 하나만 골라봅니다.',
  '서로 다른 부서에서도 이해할 수 있는지 확인합니다.', '실제 자료 대신 준비한 예제만 사용합니다.',
  '리더가 다음 주에 관찰할 한 가지를 적습니다.', '지사에서도 같은 방법으로 결과를 확인합니다.',
];

export function localBrief(profile, month) {
  const situation = scenarioFor(month);
  const pool = cases[profile.field] ?? cases.communication;
  const [label, sample, task, output, criteria] = pool[((month - 1) + Math.floor((month - 1) / situations.length)) % pool.length];
  const practice = situation.fit === 'practice';
  return {
    month, scenario: situation.id, origin: 'local', approach: null, submitted: false,
    content: {
      course: { title: `${profile.topic} · ${label}`,
        objective: `참가자가 직접 해볼 일은 “${profile.outcome}”입니다.`, opening: `‘${label}’ 사례를 보여주고 참가자에게 어디서 같은 문제를 만나는지 묻습니다.`,
        activity: practice ? '강사가 한 번 시범을 보인 뒤 참가자가 자기 상황에 맞춰 결과물을 만듭니다. 동료와 결과를 바꿔 봅니다.' : '한 가지 사례를 시연하고 참가자가 각자 써 본 뒤 짝과 확인합니다.',
        review: '처음 결과와 수정한 결과를 비교합니다. 다음 업무에서 적용할 행동 한 가지를 적게 합니다.' },
      exercise: { setup: `연습 상황 · ${sample}. ${situation.constraint}`, task: `${task} ${exerciseEnds[(month - 1) % situations.length]}`,
        deliverable: output, criteria, debrief: '왜 그 방식을 골랐는지, 같은 방법을 다른 업무에 쓴다면 무엇을 바꿀지 묻습니다.' },
      inquiry: { client: situation.client, audience: profile.audience, message: `“${profile.topic} 교육을 알아보고 있습니다. ${situation.constraint} 어떤 과정이 가능할까요?”`, concern: situation.constraint },
    },
  };
}

export function briefFor(state, month) {
  return state.career.brief?.month === month ? state.career.brief : localBrief(state.profile, month);
}

export function validMonthly(brief) {
  return brief && Number.isSafeInteger(brief.month) && brief.month > 0 && ['local', 'ai'].includes(brief.origin)
    && (brief.scenario === undefined || situations.some((item) => item.id === brief.scenario))
    && [null, 'demo', 'practice'].includes(brief.approach) && typeof brief.submitted === 'boolean' && Boolean(normalizeBrief(brief.content));
}
