import { activityBlock, careerActions, channels, contentYield, dateLabel, expansions, feeDetails, leadChoices, monthlyChoices, monthNumber, MONTH_WEEKS, sources, standing, studioChoices, studioProgress } from './campaign.mjs';
import { briefFor, scenarioFor } from './monthly.mjs';
import { incidentActions, incidentFor } from './interactions.mjs';
import { agendaActions, blocks, lessonRequest, methods } from './lesson.mjs';
import { lifestyleChoices } from './lifestyle.mjs';
import { marketOf, materialCount } from './market.mjs';
import { ASSISTANT_FEE, growthChoices, growthProgress, ROOM_RENT } from './growth.mjs';

const el = (id) => document.getElementById(id);
const node = (tag, text, className) => Object.assign(document.createElement(tag), { textContent: text, className: className ?? '' });
const stages = {
  contacted: '답장 대기', inquiry: '문의 도착', qualified: '조건 확인', sent: '견적 검토 중',
  booked: '일정 확정', delivered: '출강 완료', checkin: '결과 공유', complete: '종료', expired: '기한 종료', declined: '거절 완료',
};
const inboxOrder = { inquiry: 1, qualified: 1, sent: 3, contacted: 3, checkin: 3, delivered: 4, declined: 5 };

function coachButton(context) {
  const button = node('button', context === 'classroom' ? '수강생에게 직접 답해 보기' : '담당자에게 직접 답해 보기', 'coach-action');
  button.type = 'button';
  button.dataset.coach = context;
  return button;
}

export function renderClassroom(state, buttonFor) {
  const session = state.career.session;
  const item = state.career.leads.find((entry) => entry.id === session.lead);
  if (session.lesson?.mode === 'agenda') { renderAgenda(session, item, buttonFor); return; }
  const incident = incidentFor(session);
  el('panel-kicker').textContent = `돌발상황 ${session.turn + 1}/2 · ${item.client}`;
  el('panel-title').textContent = incident.title;
  el('panel-text').textContent = incident.situation;
  const time = node('div', `남은 대응 시간 ${session.remaining}분 · 지금 할 일: ${incident.goal}${incident.priority ? ` · 우선할 것: ${incident.priority}` : ''}`, 'incident-clock');
  const choices = incidentActions(session).map((option) => buttonFor(`incident:${option.id}`, option.label,
    option.minutes ? `${option.minutes}분` : '즉시', '', option.minutes > session.remaining ? '남은 시간이 부족해요.' : ''));
  const marker = node('p', session.incidentSource === 'library' ? '분야별 돌발상황' : '저장한 출강 상황', 'incident-origin');
  const latest = session.dialogue?.at(-1);
  const actor = latest ? node('p', `수강생 · ${latest.reaction}`, 'actor-reply') : null;
  el('action-list').replaceChildren(marker, time, ...([actor].filter(Boolean)), ...choices, coachButton('classroom'));
}

function renderAgenda(session, item, buttonFor) {
  const { plan, index, prepared } = session.lesson;
  const stage = plan.order[index];
  el('panel-kicker').textContent = `강의 순서 ${index + 1}/4 · ${item.client}`;
  el('panel-title').textContent = blocks[stage].label;
  const requirement = lessonRequest(item);
  el('panel-text').textContent = stage === 'practice' ? `${methods[plan.method]} · ${plan.task}`
    : stage === 'review' ? `오늘 확인할 결과물 · ${plan.output}` : `담당자 요청 · ${requirement.goal}`;
  const timeline = node('ol', '', 'lesson-track');
  for (const [indexInPlan, key] of plan.order.entries()) {
    const row = node('li', `${indexInPlan + 1}. ${blocks[key].label} ${plan.minutes[key]}분`);
    if (indexInPlan === index) row.setAttribute('aria-current', 'step');
    timeline.append(row);
  }
  const time = node('div', `${prepared ? '내 강의안' : '기본 강의안'} · 이 순서 ${plan.minutes[stage]}분 · 남은 여유 ${session.remaining}분`, 'incident-clock');
  const choices = agendaActions(session).map((option) => buttonFor(option.id, option.label, option.cost ? `여유 ${option.cost}분 사용` : '예정 시간', '', option.cost > session.remaining ? '여유 시간이 부족해요.' : ''));
  el('action-list').replaceChildren(timeline, time, ...choices);
}

function briefDetail(title, entries, open = false) {
  const block = node('details', '', 'brief-sheet');
  block.open = open;
  const list = node('dl', '');
  for (const [label, value] of entries) list.append(node('dt', label), node('dd', value));
  block.append(node('summary', title), list);
  return block;
}

function showMonthly(state, buttonFor) {
  const month = monthNumber(state.career.turn);
  const brief = briefFor(state, month);
  const scenario = scenarioFor(month, brief);
  const { course, exercise, inquiry } = brief.content;
  el('panel-kicker').textContent = `${month}개월 차 · 이번 달 기획`;
  el('panel-title').textContent = scenario.title;
  el('panel-text').textContent = scenario.constraint;
  const origin = brief.origin === 'ai' ? '이전에 저장한 시나리오' : '분야별 월간 시나리오';
  const used = brief.submitted ? ' · 제안 보냄' : brief.approach ? ` · ${brief.approach === 'demo' ? '시연형' : '실습형'} 준비 완료` : '';
  el('monthly-brief').replaceChildren(node('p', `${origin} · ${scenario.minutes}분${used}`, 'brief-source'),
    briefDetail('기업 문의 · ' + inquiry.client, [['대상', inquiry.audience], ['문의', inquiry.message], ['제약', inquiry.concern]], true),
    briefDetail('강의 과정 · ' + course.title, [['목표', course.objective], ['도입', course.opening], ['진행', course.activity], ['확인', course.review]]),
    briefDetail('실습 사례와 피드백', [['상황', exercise.setup], ['과업', exercise.task], ['제출물', exercise.deliverable], ['확인', exercise.criteria], ['질문', exercise.debrief]]));
  el('action-list').replaceChildren(...monthlyChoices(state).map((item) => buttonFor(item.id, item.label, `${item.hours}시간`, item.hint, item.blocked)));
}

export function renderCareerPanel(state, lane, buttonFor, teaching) {
  const { career } = state;
  if (lane === 'monthly') { showMonthly(state, buttonFor); return; }
  if (lane === 'growth') {
    const { points } = standing(career);
    const progress = growthProgress(career);
    const program = progress.program;
    el('panel-kicker').textContent = '중후반 성장';
    el('panel-title').textContent = '다음 강의를 키우는 두 길';
    el('panel-text').textContent = `현재 명성 ${points}점 · 활동과 지출을 직접 고르세요.`;
    const stages = [
      { id: 'enterprise', title: '보조강사와 대형 기업교육', status: `준비실 ${progress.room ? `임대 중 · 월 ${ROOM_RENT}만 원` : '미확보'} · 보조강사 ${progress.assistant ? `섭외 완료 · 출강당 ${ASSISTANT_FEE}만 원` : '미섭외'} · 대형 출강 ${progress.enterpriseCount}회` },
      { id: 'own', title: '내 이름으로 여는 자체 과정', status: program ? `${program.title} · ${program.stage === 'enrolling' ? `신청 ${program.enrolled}명 · ${dateLabel(program.until)}까지` : program.stage === 'booked' ? '개설 확정' : '다음 모집 준비'} · 진행 ${progress.ownCount}회` : '명성 65점부터 과정 기획을 시작할 수 있습니다.' },
    ];
    const choices = growthChoices(state, points);
    el('action-list').replaceChildren(...stages.map((entry) => {
      const block = node('section', '', 'growth-track');
      const buttons = node('div', '', 'actions');
      for (const item of choices.filter((choice) => choice.track === entry.id)) {
        const terms = [item.hours ? `${item.hours}시간` : '', item.price ? `${item.price}만 원` : ''].filter(Boolean).join(' · ');
        buttons.append(buttonFor(item.id, item.label, terms, item.hint, item.blocked));
      }
      block.append(node('h3', entry.title), node('p', entry.status, 'panel-text'), buttons);
      return block;
    }));
    return;
  }
  if (lane === 'lifestyle') {
    el('panel-kicker').textContent = '생활과 꾸미기';
    el('panel-title').textContent = '일하는 방과 옷차림';
    el('panel-text').textContent = '번 돈으로 공간과 옷차림을 바꾸거나, 장거리 출강에 쓸 차를 마련할 수 있습니다.';
    el('action-list').replaceChildren(...lifestyleChoices(state).map((item) => item.id
      ? buttonFor(item.id, item.label, item.price ? `${item.price}만 원` : '', item.hint, item.blocked)
      : node('p', `${item.label}${item.hint ? ` · ${item.hint}` : ''}`, 'lesson-note')));
    return;
  }
  if (lane === 'studio') {
    const studio = studioProgress(career);
    el('panel-kicker').textContent = '투자와 확장';
    el('panel-title').textContent = '다음 강의에 투자한다';
    const owned = [studio.gear && '촬영 장비', studio.training && (studio.certificate ? '게임 내 워크숍 진행 자격' : '워크숍 과정 수료'), ...Object.entries(studio.courses).map(([id, course]) => `${expansions[id].label} ${course.stage === 'ready' ? '출강 가능' : '개발 중'}`)].filter(Boolean);
    el('panel-text').textContent = owned.length ? `보유 · ${owned.join(' · ')}` : '촬영 장비, 새 강의 과정, 워크숍 진행 자격에 투자할 수 있습니다.';
    el('action-list').replaceChildren(...studioChoices(state, teaching).map((item) => buttonFor(item.id, item.label, `${item.hours}시간${item.cash < 0 ? ` · ${-item.cash}만 원` : ''}`, item.hint, item.blocked)));
    return;
  }
  el('panel-kicker').textContent = { teach: '과정과 연습', publish: '콘텐츠 발행', pitch: '문의와 출강' }[lane];
  el('panel-title').textContent = { teach: '다음 강의를 다듬는다', publish: '이번 주에 무엇을 올릴까?', pitch: '담당자와 일정을 잡는다' }[lane];
  el('panel-text').textContent = {
    teach: `반영할 현장 피드백 ${materialCount(career, 'feedback')}건. 공개강의나 출강에서 다음에 연습할 내용을 얻습니다.`,
    publish: `새 사례 · 영상 ${materialCount(career, 'video')}개 · 글 ${materialCount(career, 'text')}개. 이번 달 관심 주제에 맞는 새 사례가 담당자에게 더 잘 닿습니다.`,
    pitch: '콘텐츠 문의, 직접 제안과 재의뢰를 확인하고 답합니다. 날짜가 잡힌 출강을 진행해야 강의료가 들어옵니다.',
  }[lane];
  el('action-list').replaceChildren(...Object.entries(careerActions).filter(([, action]) => action.lane === lane).map(([id, action]) => {
    const channel = id.slice('career-'.length);
    const gain = channels[channel] && contentYield(state, channel);
    const note = gain ? `${channels[channel].audience} +${gain.audience}명 · 담당자 노출 +${gain.exposure}회 · ${gain.fresh ? '새 사례 1개 사용' : '기존 콘텐츠 재사용'}` : action.hint;
    const cost = `${action.hours}시간${action.cash < 0 ? ` · ${-action.cash}만원` : ''}`;
    return buttonFor(id, action.label, cost, note, activityBlock(state, id));
  }));
  if (lane !== 'pitch') return;
  const priority = (item) => item.stage === 'booked' ? (item.due <= career.turn ? 0 : 2) : inboxOrder[item.stage];
  const open = career.leads.filter((item) => !['expired', 'complete'].includes(item.stage) && (item.stage !== 'declined' || item.due === career.turn))
    .sort((a, b) => priority(a) - priority(b) || a.due - b.due);
  el('accounts').replaceChildren(...open.map((item) => {
    const card = node('article', '', 'account');
    card.dataset.state = item.stage;
    const queued = ['booked', 'inquiry', 'qualified'].includes(item.stage) ? ` · ${dateLabel(item.due)}${item.stage === 'booked' ? '' : '까지'}` : '';
    card.append(node('h3', item.client), node('p', `${sources[item.source]} · ${stages[item.stage]}${queued}`), node('p', `요청 · ${item.target}${item.workshop ? ' · 실습형' : ''}`));
    if (item.participants) card.append(node('p', `참가 ${item.participants}명${item.type === 'enterprise' ? ' · 보조강사와 분반 운영' : ''}`));
    if (item.monthly) card.append(node('p', item.monthly.message), node('p', `요청 사항 · ${item.monthly.concern}`));
    if (['inquiry', 'qualified'].includes(item.stage) && item.asked && item.budget) card.append(node('p', `확인한 기관 예산 ${item.budget}만 원`));
    if (item.reply) card.append(node('p', item.reply));
    if (item.stage === 'sent' && item.proposedFee) card.append(node('p', `회신 대기 중 · 제안 ${item.proposedFee}만 원`));
    if (['booked', 'delivered'].includes(item.stage) && item.minutes) card.append(node('p', `${feeDetails(item.fee, item.minutes)} · 총 ${item.fee}만 원`));
    if (item.rating !== undefined) card.append(node('p', `강의 평가 ${item.rating}점`));
    if (item.stage === 'booked') card.append(node('p', item.plan ? '내 강의안 준비 완료' : '출강 전 강의안을 구성할 수 있어요.'));
    if (item.lessonReview) {
      const review = node('details', '', 'brief-sheet');
      review.append(node('summary', '현장 반응과 강의 후기'), node('p', `강의 순서와 실습 +${item.lessonReview.planImpact}점 · 돌발 대응 +${item.lessonReview.incidentImpact}점`));
      if (item.lessonReview.participant) review.append(node('p', `수강생 · “${item.lessonReview.participant}”`, 'actor-reply'));
      if (item.lessonReview.organizer) review.append(node('p', `담당자 · “${item.lessonReview.organizer}”`, 'actor-reply'));
      for (const note of item.lessonReview.notes) review.append(node('p', `${blocks[note.stage].label} · ${note.message}`, 'lesson-note'));
      card.append(review);
    }
    const buttons = node('div', '', 'actions');
    const negotiation = node('details', '', 'brief-sheet');
    negotiation.open = Boolean(item.reply);
    const conversation = node('div', '', 'actions');
    for (const action of leadChoices(state, item)) {
      const unavailable = state.hours < action.hours ? `${action.hours - state.hours}시간이 더 필요해요.` : '';
      const button = buttonFor(`${action.op}:${item.id}`, action.label, action.hours ? `${action.hours}시간` : '', action.hint, unavailable);
      if (['condition', 'negotiate'].includes(action.op)) conversation.append(button);
      else buttons.append(button);
    }
    card.append(buttons);
    if (conversation.children.length) {
      conversation.append(coachButton(`lead:${item.id}`));
      negotiation.append(node('summary', '조건 조율과 응대 연습'), conversation);
      card.append(negotiation);
    }
    return card;
  }));
  if (!open.length) el('accounts').append(node('p', '현재 문의함이 비어 있어요. 콘텐츠를 공개하거나 기관에 제안할 수 있습니다.', 'panel-text'));
}

export function renderMonth(state) {
  const report = state.career.lastMonth;
  el('panel-kicker').textContent = '월말 결산';
  el('panel-title').textContent = `${report.number}개월 차를 마쳤다`;
  el('panel-text').textContent = state.news || '다음 달에도 지금까지 쌓은 채널과 자료를 이어서 씁니다.';
  el('action-list').replaceChildren();
  const rows = [
    `유튜브 구독자 +${report.youtube.audience}명 · 노출 ${report.youtube.exposure}회 · 문의 ${report.youtube.inquiries}건`,
    `SNS 팔로워 +${report.social.audience}명 · 노출 ${report.social.exposure}회 · 문의 ${report.social.inquiries}건`,
    `직접 제안 ${report.outreach}건 · 재의뢰 문의 ${report.repeat}건`,
    `정중히 거절 ${report.declined ?? 0}건`,
    `출강 확정 ${report.booked}건 · 실제 진행 ${report.delivered}건`,
    `진행 출처 · ${Object.keys(sources).map((source) => `${sources[source]} ${report.bySource[source] ?? 0}건`).join(' · ')}`,
    `받은 강의료 ${report.income}만 원 · 지출 ${report.expenses}만 원 · 잔액 ${report.cash}만 원`,
    `명성 +${report.reputationGained ?? 0}점 · ${standing(state.career).name}`,
  ];
  if (report.investments) rows.push(`장비·교육·콘텐츠 투자 ${report.investments}만 원`);
  if (report.lifestyle) rows.push(`생활과 꾸미기 ${report.lifestyle}만 원`);
  if (report.growthCosts) rows.push(`준비실·보조강사·과정 모집 ${report.growthCosts}만 원`);
  if (report.delivered) rows.push(`이번 달 평균 강사료 ${Math.round(report.income / report.delivered)}만 원${report.highestFee ? ` · 최고 ${report.highestFee}만 원` : ''}`);
  el('ending').replaceChildren(...rows.map((line) => node('p', line)));
}

export function renderCareerOverview(state) {
  const career = state.career;
  const active = state.phase === 'career' || state.phase === 'career-month';
  el('career-metrics').hidden = !active;
  el('standing').hidden = !active;
  el('calendar').hidden = !active;
  if (!active) return;
  const rank = standing(career);
  el('rank').textContent = rank.name;
  el('rank-fee').textContent = `기업 2시간 예시 ${100 + rank.bonus}만 원`;
  el('rank-progress').textContent = rank.next ? `명성 ${rank.points}점 · 다음 등급까지 ${rank.next.min - rank.points}점` : `명성 ${rank.points}점 · 최고 등급`;
  const meter = el('fame-meter');
  meter.max = rank.next?.min ?? Math.max(rank.points, 175);
  meter.value = rank.points;
  el('subs').textContent = career.channels.youtube.audience;
  el('followers').textContent = career.channels.social.audience;
  el('exposures').textContent = career.channels.youtube.exposure + career.channels.social.exposure;
  el('inquiries').textContent = career.leads.filter((item) => ['inquiry', 'qualified'].includes(item.stage)).length;
  const month = state.phase === 'career-month' ? career.lastMonth.number : monthNumber(career.turn);
  const market = marketOf((month - 1) * MONTH_WEEKS + 1);
  el('calendar-title').textContent = `${month}개월 차 주간 일정`;
  el('market-note').textContent = `${market.title} · ${market.note}`;
  el('weeks').replaceChildren(...Array.from({ length: MONTH_WEEKS }, (_, index) => {
    const turn = (month - 1) * MONTH_WEEKS + index + 1;
    const tasks = career.leads.filter((item) => (item.taught || ['booked', 'delivered'].includes(item.stage)) && item.due === turn);
    const day = node('li', '', turn === career.turn ? 'current-week' : '');
    if (turn === career.turn) day.setAttribute('aria-current', 'date');
    day.append(node('strong', `${index + 1}주`), node('span', tasks.length ? tasks.map((item) => `${item.client} ${item.taught || item.stage === 'delivered' ? '완료' : '출강'}`).join(' · ') : turn < career.turn ? '마감' : '출강 일정 없음'));
    return day;
  }));
  el('contact-list').textContent = `담당자 ${career.contacts.length}명 · ${career.contacts.map((contact) => `${contact.name} ${contact.trust}${contact.nextWindow > career.turn ? ` (${dateLabel(contact.nextWindow)}부터 다음 기수 ${contact.follow ? '문의 예정' : '제안 가능'})` : ''}`).join(' · ')}`;
}
