const action = /보내|정리|확인|적(?:겠|어|습니다|고|을|기)|써[보서]|보여|시연|비교|나누|짝을|실습해|만들|기록|작성|공유|합의|바꿔|골라|점검|회신|제안/;
const constraint = /[0-9]+\s*(?:분|시간|명|쪽|개|만원|만 원)|예산|인원|기한|남은 시간|별도 앱|도구 없이|종이|수준|가능한 범위|시간 안/;
const recognition = /말씀하신|말씀해 주신|어려운|걱정|불편|첫 단계|참가자|수강생|요청하신|수강 대상|현장|부서|담당자|예산/;
const noPlan = /^(?:(?:네|예|알겠습니다|가능합니다|좋습니다|안녕하세요)[.!?,\s]*)+$/;

function recognitionIn(answer, context) {
  const keys = `${context.situation} ${context.goal}`.match(/[가-힣]{2,}/g) ?? [];
  const references = keys.map((key) => key.replace(/(?:이라면|에서|에게|으로|부터|까지|입니다|합니다|습니다|하고|이나|하며|을|를|이|가|에|의|은|는|로|도)$/u, ''));
  return recognition.test(answer) || references.some((key) => key.length >= 3 && answer.includes(key));
}

function signalsIn(context, answer) {
  const substantive = answer.length >= 12 && !noPlan.test(answer);
  return {
    listens: substantive && recognitionIn(answer, context),
    nextStep: substantive && action.test(answer),
    respectsConstraint: substantive && constraint.test(answer),
  };
}

export function responseFor(context, answer, earlier) {
  const signals = signalsIn(context, answer);
  const followUp = earlier.length > 0;
  let reaction;
  if (context.kind === 'inquiry') {
    if (!signals.respectsConstraint) reaction = followUp ? '진행 방향은 들었습니다. 수강 인원과 가능한 시간, 예산부터 확인해 주실 수 있을까요?'
      : '좋습니다. 어떤 대상을 몇 시간 동안 가르칠 수 있을지, 예산과 함께 먼저 확인해 주세요.';
    else if (!signals.nextStep) reaction = '교육 조건을 살펴주셨네요. 다음에 강사님이 보내실 자료와 제가 할 일을 알려주시겠어요?';
    else if (!signals.listens) reaction = '그 방식이 이번에 요청한 교육 대상과 과제에 어떻게 맞는지도 듣고 싶습니다.';
    else reaction = followUp ? '이제 어떤 교육을 받고 다음에 뭘 검토할지 알겠습니다. 말씀하신 범위로 과정안과 견적을 보내주세요.'
      : '참가자가 할 일과 조건을 같이 확인해 주셔서 이해했습니다. 그 과정을 확인할 예시도 한 가지 포함해 주세요.';
  } else if (!signals.listens) {
    reaction = followUp ? '안내는 들었어요. 아까 어렵다고 말씀드린 부분은 어떤 순서로 다시 해보면 될까요?'
      : '제가 방금 어려웠다고 말씀드린 부분부터 짚어주실 수 있나요?';
  } else if (!signals.nextStep) reaction = '어떤 상황인지 알아주셔서 좋습니다. 지금 제가 제일 먼저 할 일을 하나만 알려주시겠어요?';
  else if (!signals.respectsConstraint) reaction = '그렇게 해볼게요. 지금 남은 시간이나 도구로 어디까지 하면 될지도 알려주세요.';
  else reaction = followUp ? '이제 뭘 먼저 하고 어디서 확인할지 알겠어요. 말씀하신 순서로 해보고 결과를 보여드릴게요.'
    : '먼저 해볼 일과 범위를 알겠어요. 해본 뒤에 제가 한 결과를 확인해 주실 수 있나요?';
  return { reaction, signals };
}

export function practiceTips(context, answer) {
  const signals = signalsIn(context, answer);
  const strength = signals.listens ? '상대가 겪는 문제나 교육 요청을 답변에 넣었습니다.' : signals.nextStep ? '다음에 할 행동을 제안했습니다.' : '우선 대화를 시작했습니다.';
  const gap = !signals.listens ? '상대에게서 들은 문제를 한 문장으로 다시 짚어보세요.' : !signals.nextStep ? '누가 무엇을 먼저 할지 하나 적어보세요.'
    : !signals.respectsConstraint ? '시간·인원·예산·도구 중 지금 중요한 제한을 명시해보세요.' : '상대가 다음 행동을 어떻게 확인할지 한 문장 더 정해보세요.';
  const sample = context.kind === 'inquiry' ? '요청하신 참가자와 교육 시간을 먼저 확인하겠습니다. 그 시간 안에 할 과제 하나를 골라 계획과 견적을 보내드리겠습니다.'
    : '어디에서 어려웠는지 먼저 확인할게요. 남은 시간에 같은 예제 하나를 해보고, 끝난 결과를 짝과 한 번 확인합시다.';
  return { strength, gap, sample };
}
