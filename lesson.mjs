export const blocks = {
  orient: { label: '도입과 목표', steady: '오늘 완성할 결과를 먼저 보여준다', adapt: '수강생이 어려워하는 장면을 한 가지 더 묻는다' },
  model: { label: '사례 시범', steady: '준비한 사례를 단계별로 보여준다', adapt: '참가자가 겪는 상황으로 사례를 바꾼다' },
  practice: { label: '참가자 실습', steady: '정해 둔 과제와 시간을 안내한다', adapt: '과제 중간에 진행 상황을 직접 확인한다' },
  review: { label: '결과 확인과 피드백', steady: '실습 결과와 핵심을 정리한다', adapt: '참가자가 제출한 결과를 함께 고친다' },
};

export const methods = { demo: '시연 후 짧은 적용 확인', pair: '짝을 지어 서로의 결과를 확인', case: '실제 업무를 닮은 사례 실습', solo: '혼자 순서대로 따라 하는 실습' };
const order = Object.keys(blocks);
const extraTime = 3;

export function lessonRequest(item) {
  const total = item.minutes ?? 120;
  const scenario = item.monthly?.scenario;
  if (item.type === 'enterprise') return { total, method: 'pair', goal: '60명이 분반에서 실습합니다. 보조강사와 역할을 나눠 각 분반의 결과와 질문을 확인해 주세요.', handsOn: 35 };
  if (item.type === 'own') return { total, method: 'case', goal: '신청한 참가자가 자신의 사례로 직접 실습하고, 다음에 사용할 결과물을 가져가게 합니다.', handsOn: 25 };
  if (total <= 60 || ['shared-room', 'preview', 'privacy'].includes(scenario)) {
    return { total, method: 'demo', goal: '짧게 시범을 보이고 참가자가 바로 적용할 한 가지를 확인해 주세요.', handsOn: 10 };
  }
  if (item.type === 'local' || ['mixed-level', 'two-teams', 'handover'].includes(scenario)) {
    return { total, method: 'pair', goal: '경험이 다른 참가자가 서로 결과를 확인하고, 처음 온 사람도 실습을 마칠 수 있으면 좋겠습니다.', handsOn: 20 };
  }
  if (item.expansion || item.workshop || ['first-try', 'transfer', 'supervisor'].includes(scenario)) {
    return { total, method: 'case', goal: '참가자가 실제 업무를 닮은 실습 결과물을 제출하고, 다음 업무에서 어떻게 쓸지 말할 수 있으면 좋겠습니다.', handsOn: 25 };
  }
  return { total, method: 'solo', goal: '각 참가자가 도움 없이 첫 단계부터 결과를 만들 수 있는지 확인해 주세요.', handsOn: 20 };
}

export function suggestedLesson(item) {
  const request = lessonRequest(item);
  const short = request.total <= 60;
  const orient = short ? 7 : 10;
  const model = short ? 9 : 17;
  const review = short ? 7 : 12;
  const reserve = Math.floor(request.total * .3);
  return {
    order: [...order], minutes: { orient, model, practice: request.total - orient - model - review - reserve, review },
    method: request.method, task: item.lessonExercise?.task ?? `‘${item.target}’ 상황을 가정하고 첫 결과를 만들어 봅니다.`,
    output: item.lessonExercise?.deliverable ?? '참가자가 직접 만든 결과물 또는 적용할 일을 적은 한 줄',
  };
}

export function validLessonPlan(plan, total) {
  if (!plan || !Array.isArray(plan.order) || plan.order.length !== order.length || new Set(plan.order).size !== order.length || !plan.order.every((key) => order.includes(key))) return false;
  if (!Object.hasOwn(methods, plan.method) || !['task', 'output'].every((key) => typeof plan[key] === 'string' && plan[key].trim() && plan[key].length <= 200)) return false;
  if (!order.every((key) => Number.isSafeInteger(plan.minutes?.[key]) && plan.minutes[key] >= 5)) return false;
  return total === undefined || plannedMinutes(plan) <= total;
}

export const plannedMinutes = (plan) => order.reduce((sum, key) => sum + plan.minutes[key], 0);

export function setupLesson(item) {
  const request = lessonRequest(item);
  const plan = item.plan ?? suggestedLesson(item);
  return { plan, index: 0, mode: 'agenda', points: 0, notes: [], prepared: Boolean(item.plan), spare: request.total - plannedMinutes(plan) };
}

export function agendaActions(session) {
  const block = blocks[session.lesson.plan.order[session.lesson.index]];
  return [{ id: 'agenda-steady', label: block.steady, cost: 0 }, { id: 'agenda-adapt', label: block.adapt, cost: extraTime }];
}

export function respondInAgenda(session, item, id) {
  const lesson = session.lesson;
  if (lesson?.mode !== 'agenda' || !agendaActions(session).some((action) => action.id === id && action.cost <= session.remaining)) return false;
  const stage = lesson.plan.order[lesson.index];
  const { plan } = lesson;
  const earlier = plan.order.slice(0, lesson.index);
  const adapted = id === 'agenda-adapt';
  if (adapted) session.remaining -= extraTime;
  let points = 0;
  let message;
  if (stage === 'orient') {
    points = earlier.includes('practice') ? 0 : 2;
    message = earlier.includes('practice') ? '참가자가 먼저 과제를 시작했습니다. 뭘 완성해야 하는지 도입에서 뒤늦게 확인했습니다.'
      : '참가자가 오늘 무엇을 끝내야 하는지 이해하고 질문했습니다.';
  } else if (stage === 'model') {
    points = earlier.includes('practice') ? 0 : 2;
    message = earlier.includes('practice') ? '사례를 본 뒤에야 일부 참가자가 자기 결과를 어떻게 고칠지 알았습니다.'
      : '참가자가 실습에 들어가기 전에 완성 예시와 첫 단계를 확인했습니다.';
  } else if (stage === 'practice') {
    const request = lessonRequest(item);
    const enough = plan.minutes.practice >= request.handsOn;
    const match = plan.method === request.method;
    const ready = earlier.includes('orient') && earlier.includes('model');
    points = (enough ? 2 : 0) + (match ? 3 : 0) + (ready ? 2 : 0);
    message = !enough ? `“${plan.task}”를 시작했지만 배정한 ${plan.minutes.practice}분으로 결과를 마치기 어려운 참가자가 있었습니다.`
      : !ready ? `“${plan.task}”에 바로 들어가니 일부 참가자가 목표와 진행 순서를 다시 물었습니다.`
        : !match ? `${methods[plan.method]}로 진행했습니다. 담당자가 원한 연습 형태와 달라 일부 참가자는 다른 도움이 필요했습니다.`
          : `참가자가 “${plan.task}”를 해 보고 “${plan.output}”까지 만들었습니다.`;
  } else {
    const after = earlier.includes('practice');
    const enough = plan.minutes.review >= 8;
    points = after ? (enough ? 4 : 2) : 0;
    message = !after ? '실습 전에 결과를 정리했습니다. 참가자 작업을 보고 피드백할 수는 없었습니다.'
      : enough ? `“${plan.output}”에서 어떤 점을 고치면 될지 함께 정리했습니다.`
        : '실습 뒤 피드백 시간이 짧아 일부 결과만 확인했습니다.';
  }
  if (adapted) {
    points += stage === 'review' && !earlier.includes('practice') ? 0 : 1;
    message += ' 현장 확인에 여유 시간 3분을 썼습니다.';
  }
  lesson.points += points;
  lesson.notes.push({ stage, message });
  lesson.index++;
  if ((lesson.index === 1 && session.turn === 0) || (lesson.index === 3 && session.turn === 1)) lesson.mode = 'incident';
  session.last = message;
  return true;
}

export function validLessonSession(lesson, total) {
  return lesson && validLessonPlan(lesson.plan, total) && Number.isSafeInteger(lesson.index) && lesson.index >= 0 && lesson.index <= 3
    && ['agenda', 'incident'].includes(lesson.mode) && Number.isSafeInteger(lesson.points) && lesson.points >= 0 && lesson.points <= 19
    && typeof lesson.prepared === 'boolean' && lesson.spare === total - plannedMinutes(lesson.plan)
    && Array.isArray(lesson.notes) && lesson.notes.length === lesson.index && lesson.notes.every((row) => row && order.includes(row.stage) && typeof row.message === 'string' && row.message.length <= 430);
}

export function lessonVoices(lesson, item) {
  const { plan } = lesson;
  const request = lessonRequest(item);
  const before = plan.order.slice(0, plan.order.indexOf('practice'));
  const participant = plan.minutes.practice < request.handsOn ? '과제는 알겠는데 제 결과를 끝까지 만들어 볼 시간이 부족했어요.'
    : !before.includes('orient') || !before.includes('model') ? '먼저 뭘 만들어야 할지, 어떤 예시를 따라 하면 되는지 설명을 듣고 시작했으면 좋겠어요.'
      : plan.method !== request.method ? '예시를 이해했어요. 다음에는 실제로 맡은 일의 방식에 맞춰 한 번 더 해보고 싶어요.'
        : `제 손으로 ‘${plan.output}’까지 만들어 봐서 다음 업무에서 써볼 수 있겠어요.`;
  const organizer = before.includes('review') || plan.minutes.review < 8 ? '다음 과정에는 수강생 결과를 함께 보고 수정할 시간을 더 잡아주세요.'
    : plan.method !== request.method ? '결과 확인은 좋았습니다. 다음 기수에는 사전에 요청한 참여 방식에 맞춰 실습을 조정해 주세요.'
      : '요청한 참여 방식이 반영됐고 무엇을 배웠는지 결과물로 확인할 수 있었습니다.';
  return { participant, organizer };
}
