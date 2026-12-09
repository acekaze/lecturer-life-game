export const FOLLOW_WEEKS = 4;
const FOLLOW_HOURS = 12;
const LIVING_COST = 8;

export const followActions = {
  'report': { client: 'previous', stage: 'report', hours: 3, label: '결과와 다음 과정 제안 보내기', hint: '참가자가 잘한 점, 어려워한 점과 다음 기수에서 보완할 내용을 보냅니다.' },
  'thank': { client: 'previous', stage: 'report', hours: 1, label: '감사 인사와 자료만 보내기', hint: '시간을 아낍니다. 만족도가 높았던 경우 담당자가 후속 과정을 물을 수 있습니다.' },
  'repeat': { client: 'previous', stage: 'brief', hours: 3, label: '다음 기수에 맞춰 다시 제안하기', hint: '첫 강의 평가를 반영한 2시간 실습안을 보냅니다. 확정 시 70만 원.' },
  'research': { client: 'new', stage: 'find', hours: 2, label: '새 기업의 교육 수요 확인하기', hint: '회사가 교육을 찾는 이유와 참가자 유형을 확인합니다.' },
  'cold': { client: 'new', stage: 'find', hours: 1, label: '기존 소개 자료부터 보내기', hint: '빨리 보낼 수 있습니다. 관련 후기와 시강 영상이 모두 있을 때 답장이 올 수 있습니다.' },
  'new-pitch': { client: 'new', stage: 'target', hours: 3, label: '대상에 맞춘 제안 보내기', hint: '확인한 교육 목적에 맞춰 자료를 고릅니다. 답장은 다음 주에 옵니다.' },
  'ask': { client: 'new', stage: 'inquiry', hours: 3, label: '인원·수준·예산부터 묻기', hint: '어떤 범위의 강의가 필요한지 확인해 다시 제안할 일을 줄입니다.' },
  'fast-quote': { client: 'new', stage: 'inquiry', hours: 1, label: '기존 4시간 견적 85만 원 보내기', hint: '회신은 빠릅니다. 아직 참가자 수준과 예산을 모릅니다.' },
  'fit-quote': { client: 'new', stage: 'scope', hours: 2, label: '90분 실습 · 65만 원 제안하기', hint: '확인한 예산 안에서 실습 하나를 끝까지 진행하는 안을 보냅니다.' },
};

export function enterFollow(state) {
  if (state.phase !== 'result' || state.score === null || state.follow) return false;
  state.phase = 'follow';
  state.hours = FOLLOW_HOURS;
  state.follow = { week: 1, response: 0, sales: 0, previous: { stage: 'report', due: 2 }, new: { stage: 'find' } };
  state.news = '';
  state.last = '첫 기업강의를 마쳤습니다. 담당자에게 결과를 공유하거나 다음 고객을 찾아보세요.';
  return true;
}

export function bookedFees(follow) {
  return (follow.previous.fee ?? 0) + (follow.new.fee ?? 0);
}

export function followUnavailable(state, id) {
  const item = followActions[id];
  if (state.phase !== 'follow' || !item || state.follow[item.client].stage !== item.stage) return '지금은 이 행동을 할 수 없어요.';
  return state.hours < item.hours ? `시간 ${item.hours - state.hours}시간이 더 필요해요.` : '';
}

function finishFollowWeek(state) {
  const follow = state.follow;
  state.cash -= LIVING_COST;
  state.hours = FOLLOW_HOURS;
  follow.week++;
  const news = [];
  for (const id of ['previous', 'new']) {
    const client = follow[id];
    if (client.next) {
      const reply = client.next;
      delete client.next;
      Object.assign(client, reply);
      if (reply.due) client.due = follow.week + 1;
      news.push(reply.message);
      if (reply.fee) follow.sales += 9;
    } else if (client.due && follow.week > client.due) {
      client.stage = 'closed';
      client.message = '회신 기한을 넘겨 이번 일정은 종료됐어요.';
      news.push(client.message);
    }
  }
  state.news = news.join(' ');
  const bothResolved = ['booked', 'closed'].includes(follow.previous.stage) && ['booked', 'closed'].includes(follow.new.stage);
  if (follow.week > FOLLOW_WEEKS || bothResolved) {
    state.phase = 'follow-result';
    state.hours = 0;
    state.last = bookedFees(follow) ? '다음 출강 일정을 확정했습니다.' : '이번에는 새 출강 일정을 확정하지 못했습니다.';
  } else state.last = `후속 활동 ${follow.week}주 차. 생활비 ${LIVING_COST}만 원을 반영했습니다.`;
}

function awaitReply(client, message, next) {
  client.stage = 'waiting';
  client.message = message;
  client.due = null;
  client.next = next;
  return message;
}

export function followStep(state, id, quality = 3) {
  if (id === 'continue') return enterFollow(state);
  if (state.phase !== 'follow') return false;
  if (id === 'follow-advance') { finishFollowWeek(state); return true; }
  if (followUnavailable(state, id)) return false;
  const follow = state.follow;
  const item = followActions[id];
  const client = follow[item.client];
  state.hours -= item.hours;
  switch (id) {
    case 'report':
    case 'thank': {
      const useful = id === 'report';
      follow.response += useful ? 17 : 5;
      const interested = state.score >= (useful ? 60 : 80);
      state.last = awaitReply(client, useful ? '실습 결과와 다음 기수 보완안을 보냈어요.' : '감사 인사와 자료를 보냈어요.', interested
        ? { stage: 'brief', due: true, message: '이전 담당자가 다음 기수 교육안을 요청했어요.' }
        : { stage: 'closed', message: '이전 담당자가 자료를 받았습니다. 이번 기수의 추가 일정은 잡히지 않았어요.' });
      break;
    }
    case 'repeat':
      follow.sales += 10;
      state.last = awaitReply(client, '기존 기관에 다음 기수 실습안을 보냈어요.', { stage: 'booked', fee: 70, message: '이전 담당자가 다음 기수 강의를 확정했어요. 70만 원.' });
      break;
    case 'research':
      follow.sales += 8;
      client.stage = 'target';
      client.message = '업무에 처음 적용할 초보 대상 교육이 필요하다는 점을 확인했어요.';
      state.last = client.message;
      break;
    case 'cold':
    case 'new-pitch': {
      const personalised = id === 'new-pitch' && quality >= 2;
      follow.sales += personalised ? 13 : 2;
      const answered = personalised || (state.reviews >= 4 && state.videos > 0);
      state.last = awaitReply(client, personalised ? '교육 목적에 맞춘 소개와 자료를 보냈어요.' : '기존 강의 소개와 자료를 보냈어요.', answered
        ? { stage: 'inquiry', due: true, message: '새 기업 담당자가 “신입 직원 교육 견적을 받을 수 있을까요?”라고 문의했어요.' }
        : { stage: 'closed', message: '새 기업에서 답장이 오지 않았어요. 이번 일정은 마감됐습니다.' });
      break;
    }
    case 'ask':
      follow.response += quality >= 2 ? 17 : 6;
      if (quality < 2) {
        state.last = awaitReply(client, '메일을 보냈어요. 확인할 내용이 빠져 담당자가 다시 범위를 알려주기로 했습니다.', { stage: 'scope', due: true, message: '“신입 직원 20명이고 90분입니다. 예산은 70만 원이니 이 범위로 보내주세요.”' });
        break;
      }
      client.stage = 'scope';
      client.message = '신입 직원 20명, 90분, 예산 70만 원. 짧은 실습을 끝까지 해보길 원해요.';
      state.last = client.message;
      break;
    case 'fast-quote':
      follow.response += 3;
      state.last = awaitReply(client, '기존 4시간 과정 견적을 바로 보냈어요.', { stage: 'scope', due: true, message: '“4시간은 어렵고 예산이 70만 원입니다. 90분 실습안으로 다시 보내주세요.”' });
      break;
    case 'fit-quote':
      follow.sales += 10;
      state.last = awaitReply(client, '90분 안에 할 실습을 정해 65만 원 견적을 보냈어요.', { stage: 'booked', fee: 65, message: '새 기업 담당자가 강의 일정과 견적을 확정했어요. 65만 원.' });
      break;
  }
  return true;
}

export function followLegal(state) {
  return [...Object.entries(followActions).filter(([id]) => !followUnavailable(state, id)).map(([id, item]) => ({ id, label: item.label, idle: false })),
    { id: 'follow-advance', label: '이번 주 마감', idle: true }];
}
