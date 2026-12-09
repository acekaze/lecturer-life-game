function slot(label, choices) {
  return { label, choices: choices.map(([text, useful]) => ({ text, useful })) };
}

export function draftFor(action, profile) {
  if (action === 'new-pitch') return {
    title: '기업교육 제안서', brief: '새 기업은 업무에 처음 적용할 수 있는 초보자 교육을 찾고 있습니다.',
    slots: [
      slot('교육 대상과 목표', [
        [`신입 직원이 사례 하나를 직접 해봅니다. 교육 목표는 “${profile.outcome}”입니다.`, true],
        [`${profile.topic}의 기본과 심화 내용을 다양한 직급에 두루 설명합니다.`, false],
      ]),
      slot('진행안', [
        ['최근 경향과 주요 개념을 먼저 소개하고, 남는 시간에 자유 질의를 받습니다.', false],
        ['짧은 시범 뒤 각자 실습하고, 결과물 하나를 확인해 피드백합니다.', true],
      ]),
      slot('첨부할 자료', [
        ['비슷한 수강 대상을 맡아 진행한 사례와 해당 과정 자료를 첨부합니다.', true],
        ['전체 경력 목록과 채널 주소를 보내고, 관련 자료는 요청을 받으면 보냅니다.', false],
      ]),
    ],
  };
  return {
    title: '견적 문의 회신 메일', brief: '“신입 직원 교육 견적을 받을 수 있을까요?” 아직 인원, 시간과 예산 정보가 없습니다.',
    slots: [
      slot('메일 제목', [
        ['문의하신 교육 관련입니다', false],
        [`[회신] 신입 직원 ${profile.topic} 교육 견적 문의`, true],
      ]),
      slot('본문에서 확인할 내용', [
        ['참가 인원과 현재 수준, 가능한 교육 시간과 예산 범위를 알려주실 수 있을까요?', true],
        ['강사 소개와 전체 과정 목록을 보내드립니다. 보시고 필요한 내용을 알려주세요.', false],
      ]),
      slot('다음 단계', [
        ['더 필요한 사항이 생기면 편하실 때 다시 연락 부탁드립니다.', false],
        ['조건을 알려주시면 실습 범위와 견적을 정리해 보내드리겠습니다.', true],
      ]),
    ],
  };
}

export function assembleDraft(draft, choices) {
  const parts = draft.slots.map((item, index) => item.choices[choices[index]]);
  return {
    lines: parts.map((item) => item?.text ?? ''), complete: parts.every(Boolean),
    quality: parts.filter((item) => item?.useful).length,
    missing: draft.slots.filter((_, index) => parts[index] && !parts[index].useful).map((item) => item.label),
  };
}
