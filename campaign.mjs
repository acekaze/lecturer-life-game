import { briefFor, localBrief, scenarioFor } from './monthly.mjs';
import { beginClassroom, incidentActions, normalizeDialogue, respondInClassroom, signalCount } from './interactions.mjs';
import { lockClosingIncident } from './incident-library.mjs';
import { agendaActions, lessonRequest, lessonVoices, respondInAgenda, validLessonPlan } from './lesson.mjs';
import { addMaterial, availableClient, courseInterval, marketOf, materialCount, materialKey, useMaterial } from './market.mjs';
import { lifestyleChoices, lifestyleStep, travelFor } from './lifestyle.mjs';
import { ASSISTANT_FEE, finishGrowthJob, growthChoices, growthClose, growthStep } from './growth.mjs';

export const MONTH_WEEKS = 4;
export const CAREER_HOURS = 16;
export const CAREER_EXPENSE = 12;
const WORKSHOP_EXTRA = 50;
const tiers = [
  { min: 0, name: '신인 강사', bonus: 0 },
  { min: 32, name: '주목받는 강사', bonus: 15 },
  { min: 90, name: '분야 전문 강사', bonus: 35 },
  { min: 175, name: '대표 강사', bonus: 65 },
];

export function standing(career) {
  // Old saves carry their completed sessions, even when reputation was not stored yet.
  const points = career.reputation ?? career.totalDelivered * 4;
  const index = tiers.findLastIndex((tier) => points >= tier.min);
  return { ...tiers[index], points, next: tiers[index + 1] ?? null };
}

export const sources = { youtube: '유튜브', social: 'SNS', outreach: '직접 제안', repeat: '재의뢰', enterprise: '대형 기업교육', own: '자체 과정' };
export const channels = {
  youtube: { audience: '구독자', threshold: 8 },
  social: { audience: '팔로워', threshold: 7 },
};

export const expansions = {
  facilitation: { label: '팀 회의·퍼실리테이션', client: '팀장 육성 담당자', target: '팀장 대상 회의 진행 실습', cost: 80, fee: 110, pilotCost: 6 },
  ai: { label: '생성형 AI 실무 워크숍', client: '사내 디지털전환팀', target: '업무 문서를 완성하는 AI 실습', cost: 110, fee: 130, pilotCost: 8 },
};

export const studioItems = {
  'studio-gear': { label: '촬영·음향 장비 구입', hours: 2, cash: -65, hint: '앞으로 올리는 유튜브 영상에 구독자와 담당자 노출이 더 붙습니다.' },
  'studio-training': { label: '워크숍 진행 과정 수강', hours: 5, cash: -85, hint: '기업 워크숍을 준비하고 평가에 응시할 수 있습니다.' },
  'studio-certify': { label: '워크숍 진행 자격평가', hours: 4, cash: -20, hint: '과정을 수강하고 강의력 62를 갖추면 게임 속 자격을 받습니다. 명성이 낮아도 실습형 견적을 낼 수 있고, 포럼 제안 조건도 낮아집니다.' },
};

const emptyStudio = () => ({ gear: false, training: false, certificate: false, courses: {} });
export const studioProgress = (career) => career.studio ?? emptyStudio();

const elapsed = (minutes) => minutes % 60 ? `${minutes}분` : `${minutes / 60}시간`;
export const feeDetails = (fee, minutes) => `${elapsed(minutes)} 강의 · 시간당 환산 ${Math.round(fee * 60 / minutes)}만 원`;

const prospects = {
  communication: ['신입사원 교육팀', '팀장 과정 담당자', '지역 직무교육센터'],
  tools: ['사무직 디지털교육팀', '업무혁신 담당자', '지역 디지털교육센터'],
  culture: ['사내 클래스 운영팀', '복지 프로그램 담당자', '지역 평생학습관'],
};

const requests = {
  communication: ['신입 대상 업무 보고 연습', '팀장 대상 면담과 피드백', '지역 구직자 대상 면접 실습'],
  tools: ['첫 엑셀 실습과 자료 정리', '팀별 업무 자동화 시범 실습', '직장인 데이터 기초 워크숍'],
  culture: ['처음 참여하는 직원을 위한 체험', '팀별 완성품과 피드백 워크숍', '지역 주민 대상 입문 수업'],
};

export const careerActions = {
  'career-practice': { lane: 'teach', label: '강의 사례를 바꿔 리허설하기', hours: 3, max: 2, hint: '첫 리허설에서 영상 사례를 준비합니다. 현장 피드백을 반영하면 강의력도 오릅니다.' },
  'career-public': { lane: 'teach', label: '소규모 공개강의 열기', hours: 5, cash: -6, max: 1, hint: '수강자 후기, 현장 피드백과 글·영상에 쓸 사례를 얻습니다.' },
  'career-write': { lane: 'publish', label: '블로그 글과 책 원고 쓰기', hours: 3, max: 2, hint: '전문 글과 원고를 하나씩 쌓습니다. 이후 SNS에 공유할 사례가 생깁니다.' },
  'career-book': { lane: 'publish', label: '원고를 묶어 책 출간하기', hours: 4, cash: -25, max: 1, hint: '원고 세 꼭지와 출간비가 필요합니다. 책은 담당자에게 보여줄 자료가 됩니다.' },
  'career-youtube': { lane: 'publish', label: '유튜브에 강의 실습 영상 올리기', hours: 4, max: 2, hint: '구독자와 담당자 노출이 늘어납니다. 관련 담당자가 영상을 보고 문의할 수 있습니다.' },
  'career-social': { lane: 'publish', label: 'SNS에 현장 사례 공유하기', hours: 2, max: 2, hint: '팔로워가 늘어납니다. 쌓아 둔 글과 후기가 있으면 담당자에게 더 잘 닿습니다.' },
  'career-outreach': { lane: 'pitch', label: '지역 기관에 맞춤 제안하기', hours: 3, max: 1, hint: '모집이 열린 달에 한 건 제안합니다. 주간 마감 때 답을 받습니다.' },
  'career-reconnect': { lane: 'pitch', label: '기존 담당자에게 후속 과정 제안하기', hours: 3, max: 1, hint: '다음 기수 일정이 열린 담당자에게 제안합니다.' },
  'career-forum': { lane: 'pitch', label: '업계 포럼 특강에 제안하기', hours: 3, max: 1, hint: '주최 측이 분야 전문 강사를 찾습니다. 기업 단독 출강보다 많은 참가자를 만납니다.' },
};

const ledger = () => ({ youtube: { audience: 0, exposure: 0, inquiries: 0 }, social: { audience: 0, exposure: 0, inquiries: 0 }, outreach: 0, repeat: 0, booked: 0, declined: 0, delivered: 0, income: 0, expenses: 0, investments: 0, lifestyle: 0, growthCosts: 0, reputationGained: 0, highestFee: 0, bySource: { youtube: 0, social: 0, outreach: 0, repeat: 0, enterprise: 0, own: 0 } });

export const monthNumber = (turn) => Math.floor((turn - 1) / MONTH_WEEKS) + 1;
export const weekNumber = (turn) => (turn - 1) % MONTH_WEEKS + 1;
export const dateLabel = (turn) => `${monthNumber(turn)}개월 차 ${weekNumber(turn)}주`;

function lead(campaign, source, client, stage, baseFee, target, turn, { minutes = 120, type = 'company', expansion = null } = {}) {
  const id = campaign.nextId++;
  const rank = standing(campaign);
  const fee = baseFee + (stage === 'booked' ? 0 : type === 'local' ? Math.min(rank.bonus, 10) : rank.bonus);
  const budget = fee + (type !== 'local' && (source === 'youtube' || source === 'repeat' || id % 3 === 0) ? WORKSHOP_EXTRA : 10);
  const far = stage !== 'booked' && (type === 'forum' || type === 'enterprise' || (type === 'company' && id % 3 === 0));
  const item = { id: String(id), source, client, stage, fee, baseFee, budget, target, due: turn, minutes, type, expansion, far };
  if (type === 'enterprise') item.participants = 60;
  campaign.leads.push(item);
  return item;
}

export function enterCareer(state) {
  if (state.phase !== 'follow-result' || !state.follow || state.career) return false;
  const [client, next] = prospects[state.profile.field];
  const career = {
    turn: 1, nextId: 1, booked: {}, leads: [], contacts: [{ name: client, trust: state.score }],
    channels: { youtube: { audience: state.videos * 12, exposure: 0, carry: 0 }, social: { audience: state.articles * 8 + state.readers * 2, exposure: 0, carry: 0 } },
    skills: { teaching: 0, response: 0, sales: 0 }, current: ledger(), lastMonth: null, totalDelivered: 0,
    reputation: Math.max(0, Math.floor((state.score - 55) / 10)) + state.localCount * 2 + Math.min(2, state.books), studio: emptyStudio(),
    brief: localBrief(state.profile, 1), materials: { video: state.videos > 0 ? 1 : 0, text: state.articles > 0 ? 1 : 0, feedback: state.reviews > 0 ? 1 : 0 },
  };
  const past = state.follow;
  if (past.previous.fee) lead(career, 'repeat', client, 'booked', past.previous.fee, '다음 기수 실습', 1);
  if (past.new.fee) {
    career.contacts.push({ name: next, trust: 55 });
    lead(career, 'outreach', next, 'booked', past.new.fee, '확정한 90분 실습', 2, { minutes: 90 });
  }
  state.career = career;
  state.phase = 'career';
  state.hours = CAREER_HOURS;
  state.news = '';
  state.last = '기존 후기·영상·책·담당자와 확정된 출강을 가져왔습니다.';
  return true;
}

export function monthlyChoices(state) {
  if (state.phase !== 'career') return [];
  const brief = briefFor(state, monthNumber(state.career.turn));
  const choices = brief.submitted ? [] : [
    { id: 'monthly-demo', approach: 'demo', hours: 2, label: '시연 + 짧은 적용 확인', hint: '핵심 사례를 보여주고 참가자별 체크리스트로 적용을 확인합니다.' },
    { id: 'monthly-practice', approach: 'practice', hours: 4, label: '실습 + 결과물 피드백', hint: '참가자가 직접 결과를 만들고 강사가 확인한 뒤 한 번 더 시도합니다.' },
    { id: 'monthly-pitch', hours: 2, label: '이 과정으로 기업에 제안하기', hint: '이번 달 가상 의뢰에 선택한 운영안으로 제안합니다.' },
  ];
  return choices.map((item) => ({ ...item,
    blocked: item.approach && brief.approach === item.approach ? '현재 준비한 운영안이에요.'
      : item.id === 'monthly-pitch' && !brief.approach ? '위에서 운영안을 준비하세요.'
        : state.hours < item.hours ? `${item.hours - state.hours}시간이 더 필요해요.` : '',
  }));
}

function monthlyStep(state, id) {
  const action = monthlyChoices(state).find((choice) => choice.id === id);
  if (!action || action.blocked) return false;
  const month = monthNumber(state.career.turn);
  const brief = briefFor(state, month);
  const situation = scenarioFor(month, brief);
  state.career.brief = brief;
  state.hours -= action.hours;

  if (action.approach) {
    const firstPractice = !brief.approach;
    brief.approach = action.approach;
    if (firstPractice) state.career.skills.teaching += 2;
    const consequence = situation.fit === 'practice' ? '참가자의 결과물을 받아야 하므로 직접 해보고 피드백받을 시간이 필요합니다.'
      : '긴 개인 실습을 하기 어려운 자리여서 시연과 짧은 적용 확인이 잘 맞습니다.';
    state.last = `${brief.approach === situation.fit ? '운영안을 준비했습니다. 현장 요청과 맞습니다.' : '운영안을 준비했습니다. 담당자가 조정을 요청할 수 있어요.'} ${consequence}`;
    return true;
  }
  brief.submitted = true;
  const item = lead(state.career, 'outreach', brief.content.inquiry.client, 'contacted', situation.fee,
    brief.content.course.title, state.career.turn + 1, { minutes: situation.minutes });
  item.monthly = {
    fit: brief.approach === situation.fit, waiting: false, scenario: situation.id,
    message: brief.content.inquiry.message, concern: brief.content.inquiry.concern,
  };
  item.lessonExercise = { task: brief.content.exercise.task, deliverable: brief.content.exercise.deliverable };
  state.career.current.outreach++;
  state.career.skills.sales += 2;
  state.last = `‘${brief.content.course.title}’ 과정을 ${item.client}에 제안했습니다.`;
  return true;
}

export function contentYield(state, source) {
  const known = state.career.channels[source];
  const repeat = state.career.booked[`career-${source}`] ?? 0;
  const evidence = source === 'youtube' ? (state.books ? 1 : 0) + Math.min(2, Math.floor(state.reviews / 4))
    : Math.min(2, state.articles) + (state.books ? 1 : 0);
  const gear = source === 'youtube' && studioProgress(state.career).gear;
  const fresh = materialCount(state.career, materialKey(source)) > 0;
  const demand = marketOf(state.career.turn)[source];
  return {
    audience: Math.max(2, (source === 'youtube' ? 10 : 14) + Math.min(6, Math.floor(known.audience / 70)) + evidence - repeat * 4 + (fresh ? 4 : -4) + (gear ? 5 : 0)),
    exposure: fresh ? Math.max(2, (source === 'youtube' ? 5 : 4) + Math.min(1, evidence) + demand - repeat + (gear ? 1 : 0))
      : Math.max(0, 1 + (demand >= 2 ? 1 : 0) - repeat),
    fresh,
  };
}

export function activityBlock(state, id) {
  const action = careerActions[id];
  if (!action || state.phase !== 'career') return '지금 할 수 없어요.';
  if ((state.career.booked[id] ?? 0) >= action.max) return '이번 주에는 여기까지예요.';
  if (state.hours < action.hours) return `${action.hours - state.hours}시간이 더 필요해요.`;
  if (action.cash < 0 && state.cash < -action.cash) return `비용 ${-action.cash}만 원이 필요해요.`;
  if (id === 'career-book' && state.sections < (state.books + 1) * 3) return `원고 ${(state.books + 1) * 3 - state.sections}꼭지가 더 필요해요.`;
  if (id === 'career-practice' && state.career.booked[id] && !materialCount(state.career, 'feedback')) return '다시 연습할 때 반영할 현장 피드백이 필요해요.';
  if (id === 'career-outreach' && state.career.lastRegionalMonth === monthNumber(state.career.turn)) return '이번 달 지역 기관 과정에는 이미 제안했어요.';
  if (id === 'career-outreach' && weekNumber(state.career.turn) > marketOf(state.career.turn).localClose) return '이번 달 지역 기관 신규 모집이 끝났어요.';
  if (id === 'career-outreach' && !availableClient(state.career, prospects[state.profile.field][2])) return '지역 기관은 지금 다음 기수를 준비 중이에요.';
  if (id === 'career-reconnect' && !reconnectContact(state.career)) return '관계가 쌓인 담당자 중 비어 있는 후속 일정이 없어요.';
  if (id === 'career-forum' && standing(state.career).points < (studioProgress(state.career).certificate ? 65 : 90)) return studioProgress(state.career).certificate ? '워크숍 진행 자격 보유자는 명성 65점부터 제안할 수 있어요.' : '분야 전문 강사부터 제안할 수 있어요.';
  if (id === 'career-forum' && state.career.leads.some((item) => item.client === '업계 포럼 운영팀' && !['complete', 'expired', 'delivered'].includes(item.stage))) return '이미 포럼 특강 일정을 협의하고 있어요.';
  if (id === 'career-forum' && !availableClient(state.career, '업계 포럼 운영팀')) return '업계 포럼은 아직 다음 회차를 열지 않았어요.';
  return '';
}

function reconnectContact(career) {
  return career.contacts.find((contact) => contact.trust >= 60 && contact.type !== 'enterprise' && !contact.follow && availableClient(career, contact.name));
}

export function studioChoices(state, teaching) {
  const career = state.career;
  const studio = studioProgress(career);
  const options = [];
  if (!studio.gear) options.push({ id: 'studio-gear', ...studioItems['studio-gear'] });
  if (!studio.training) options.push({ id: 'studio-training', ...studioItems['studio-training'] });
  else if (!studio.certificate) options.push({ id: 'studio-certify', ...studioItems['studio-certify'], blocked: teaching < 62 ? '강의력 62 이상이 필요해요.' : '' });
  for (const [id, program] of Object.entries(expansions)) {
    const course = studio.courses[id];
    if (!course) options.push({ id: `studio-plan:${id}`, label: `${program.label} 과정 개발`, hours: 5, cash: -program.cost, hint: '강의안을 만들고 파일럿을 준비합니다.' });
    else if (course.stage === 'draft') options.push({ id: `studio-pilot:${id}`, label: `${program.label} 파일럿`, hours: 5, cash: -program.pilotCost, hint: '시험 강의를 열고 사례와 후기를 확보합니다. 새 주제로 기업에 제안할 수 있습니다.' });
    else {
      options.push({ id: `studio-series:${id}`, label: `${program.label} 영상 시리즈`, hours: 4, cash: -15, hint: '이 과정에 맞는 담당자 노출을 쌓아 전용 문의를 받습니다. 노출이 8회 쌓이면 주간 마감에 문의가 들어올 수 있습니다.' });
      options.push({ id: `studio-pitch:${id}`, label: `${program.label} 직접 제안`, hours: 3, cash: 0, hint: `${program.client}에게 새 과정을 소개합니다.`, blocked: availableClient(career, program.client) ? '' : '이미 협의 중이거나 다음 기수를 기다리고 있어요.' });
    }
  }
  return options.map((item) => ({ ...item, blocked: item.blocked || (career.booked[item.id] ? '이번 주에는 여기까지예요.' : '')
    || (state.hours < item.hours ? `${item.hours - state.hours}시간이 더 필요해요.` : '')
    || (item.cash < 0 && state.cash < -item.cash ? `비용 ${-item.cash}만 원이 필요해요.` : '') }));
}

function studioStep(state, id, teaching) {
  const item = studioChoices(state, teaching).find((choice) => choice.id === id);
  if (!item || item.blocked) return false;
  const career = state.career;
  const studio = career.studio ??= emptyStudio();
  state.hours -= item.hours;
  state.cash += item.cash;
  career.booked[id] = 1;
  career.current.expenses -= item.cash;
  career.current.investments = (career.current.investments ?? 0) - item.cash;
  const [verb, specialty] = id.split(':');
  const program = expansions[specialty];
  if (id === 'studio-gear') {
    studio.gear = true;
    state.last = '촬영 장비를 구입했습니다. 다음 영상의 시청자와 담당자 반응이 달라집니다.';
  } else if (id === 'studio-training') {
    studio.training = true;
    career.skills.teaching += 5;
    state.last = '워크숍 진행 과정을 수강하고 실습 방식을 정리했습니다.';
  } else if (id === 'studio-certify') {
    studio.certificate = true;
    state.last = '게임 내 워크숍 진행 자격을 획득했습니다. 실습형 의뢰와 포럼 제안에 쓸 수 있습니다.';
  } else if (verb === 'studio-plan') {
    studio.courses[specialty] = { stage: 'draft', reach: 0 };
    state.last = `‘${program.label}’ 과정 초안을 만들었습니다. 파일럿에서 실제로 가르쳐보세요.`;
  } else if (verb === 'studio-pilot') {
    studio.courses[specialty].stage = 'ready';
    state.reviews += 3;
    career.skills.teaching += 3;
    addMaterial(career, 'video');
    addMaterial(career, 'feedback');
    state.last = `‘${program.label}’ 파일럿을 마쳤습니다. 이제 콘텐츠를 만들고 기업에 제안할 수 있습니다.`;
  } else if (verb === 'studio-series') {
    const gain = contentYield(state, 'youtube');
    useMaterial(career, 'video');
    studio.courses[specialty].reach = Math.min(24, studio.courses[specialty].reach + gain.exposure);
    gainChannel(career, 'youtube', gain);
    state.videos++;
    state.last = `‘${program.label}’ 영상 공개 · 구독자 +${gain.audience}명 · 이 분야 담당자 노출 +${gain.exposure}회`;
  } else {
    lead(career, 'outreach', program.client, 'contacted', program.fee, program.target, career.turn + 1, { expansion: specialty });
    career.current.outreach++;
    career.skills.sales += 2;
    state.last = `${program.client}에 ‘${program.label}’ 과정을 제안했습니다.`;
  }
  return true;
}

export function leadChoices(state, item) {
  if (state.phase !== 'career') return [];
  const trip = travelFor(state.career, item);
  const hours = item.type === 'enterprise' ? 8 : item.type === 'own' && item.minutes >= 180 ? 6 : item.workshop ? 6 : 4;
  const extraFee = item.type === 'enterprise' ? ` · 보조강사 진행비 ${ASSISTANT_FEE}만 원` : '';
  const timeInfo = (workHours) => `준비·이동 포함 ${workHours + trip.hours}시간${trip.label ? ` · ${trip.label}` : ''}${extraFee}.`;
  if (['inquiry', 'qualified'].includes(item.stage)) {
    const terms = item.minutes ? `${feeDetails(item.fee, item.minutes)} · ` : '';
    const options = [{ op: 'quote', hours: 2, label: `기본 과정 · ${item.fee}만 원 제안`, hint: `${terms}${timeInfo(hours)}` }];
    if (item.type !== 'enterprise' && (standing(state.career).bonus > 0 || studioProgress(state.career).certificate) && (item.budget ?? item.fee) >= item.fee + WORKSHOP_EXTRA) {
      const scale = item.minutes ? `${feeDetails(item.fee + WORKSHOP_EXTRA, item.minutes + 60)} · ` : '';
      options.push({ op: 'workshop', hours: 3, label: `실습형 과정 · ${item.fee + WORKSHOP_EXTRA}만 원 제안`, hint: `${scale}${timeInfo(6)}` });
    }
    if (!item.asked) options.push({ op: 'condition', hours: 1, label: '담당자에게 예산과 현장 조건 묻기', hint: '견적을 보내기 전에 담당자가 고려할 조건을 확인합니다.' });
    options.push({ op: 'negotiate', hours: 2, label: '희망 강사료로 다시 제안하기', hint: '다른 금액을 입력합니다. 예산을 넘으면 담당자가 답합니다.' });
    options.push({ op: 'decline', hours: 0, label: '정중히 거절하기', hint: '이 문의를 종료하고 일정을 비워 둡니다.' });
    return options;
  }
  if (item.stage === 'sent') return [{ op: 'decline', hours: 0, label: '보낸 제안 철회하기', hint: '아직 확정되지 않은 제안을 철회합니다.' }];
  if (item.stage === 'booked') {
    const choices = [{ op: 'prepare', hours: item.plan ? 0 : 3, label: item.plan ? '강의 순서와 실습 수정하기' : '담당자 요청에 맞춰 강의안 구성하기', hint: '순서와 시간, 실습 방법, 수강자가 제출할 결과를 정합니다.' }];
    if (item.due <= state.career.turn) choices.push({ op: 'teach', hours: hours + trip.hours, label: item.type === 'own' ? '이번 주 자체 과정 운영하기' : '이번 주 출강하기', hint: `수입 ${item.fee}만 원${trip.label ? ` · ${trip.label}` : ''}${extraFee}.` });
    return choices;
  }
  if (item.stage === 'delivered' && item.type !== 'own') return [{ op: 'report', hours: 2, label: '결과 공유하고 후속 과정 제안하기', hint: item.type === 'enterprise' ? '결과를 정리합니다. 대형 교육은 다음 기수가 열릴 때 다시 제안할 수 있어요.' : '담당자 신뢰가 충분하면 다음 기수 문의로 이어집니다.' }];
  return [];
}

export function useDialogue(state, scope, answer, raw) {
  const reply = normalizeDialogue(raw);
  if (!reply || typeof answer !== 'string' || !answer.trim() || answer.length > 500) return false;
  const message = { ...reply, answer: answer.trim() };
  if (scope === 'classroom' && state.phase === 'career-live') {
    const session = state.career.session;
    if (session.lesson && session.lesson.mode !== 'incident') return false;
    const talks = session.dialogue ?? [];
    const minutes = talks.length ? 3 : 4;
    if (talks.length >= 2 || session.remaining < minutes) return false;
    if (session.turn === 1) lockClosingIncident(state);
    session.dialogue = [...talks, message];
    session.remaining -= minutes;
    state.last = `수강생 · ${reply.reaction}`;
    return true;
  }
  if (!scope.startsWith('lead:') || state.phase !== 'career' || state.hours < 1) return false;
  const item = state.career.leads.find((entry) => entry.id === scope.slice('lead:'.length));
  if (!item || !['inquiry', 'qualified'].includes(item.stage) || (item.dialogue?.length ?? 0) >= 2) return false;
  item.dialogue = [...(item.dialogue ?? []), message];
  item.reply = reply.reaction;
  state.hours--;
  const fit = signalCount(reply.signals);
  state.career.skills.response += fit >= 2 ? 3 : 1;
  if (fit >= 2) {
    item.stage = 'qualified';
    item.scopeReady = true;
  }
  state.last = `${item.client} · ${reply.reaction}`;
  return true;
}

function addInbound(state, source) {
  const career = state.career;
  const channel = career.channels[source];
  const config = channels[source];
  if (channel.carry < config.threshold || career.leads.some((item) => item.source === source && ['inquiry', 'qualified', 'sent'].includes(item.stage))) return null;
  const pool = prospects[state.profile.field];
  const start = (career.turn + (source === 'social' ? 1 : 0)) % pool.length;
  const candidates = [start, (start + 1) % pool.length, (start + 2) % pool.length];
  const index = candidates.find((slot) => availableClient(career, pool[slot]));
  if (index === undefined) return null;
  channel.carry -= config.threshold;
  const client = pool[index];
  career.current[source].inquiries++;
  const type = index === 2 ? 'local' : 'company';
  const minutes = type === 'local' || source === 'youtube' ? 120 : 90;
  const fee = type === 'local' ? 48 : source === 'youtube' ? 100 : 78;
  return lead(career, source, client, 'inquiry', fee, requests[state.profile.field][index], career.turn + 2, { minutes, type });
}

function expansionInbox(state, updates) {
  const career = state.career;
  for (const [id, course] of Object.entries(studioProgress(career).courses)) {
    const program = expansions[id];
    if (course.reach < 8 || !availableClient(career, program.client)) continue;
    course.reach -= 8;
    lead(career, 'youtube', program.client, 'inquiry', program.fee, program.target, career.turn + 2, { expansion: id });
    career.current.youtube.inquiries++;
    updates.push(`‘${program.label}’ 시리즈를 본 ${program.client}에서 문의했습니다.`);
  }
}

function quoteLimit(career, item) {
  const trust = career.contacts.find((contact) => contact.name === item.client)?.trust ?? 0;
  const headroom = item.scopeReady ? (trust >= 80 ? 25 : item.type === 'local' ? 5 : 15) : 0;
  return Math.min(item.budget ?? item.fee, item.fee + headroom);
}

function openFollowUps(career, updates) {
  for (const contact of career.contacts) {
    if (!contact.follow || !availableClient(career, contact.name)) continue;
    const { fee, minutes, type, expansion } = contact.follow;
    lead(career, 'repeat', contact.name, 'inquiry', fee, '다음 기수에 맞춘 후속 실습', career.turn + 1, { minutes, type, expansion });
    delete contact.follow;
    addReputation(career, 2);
    career.current.repeat++;
    updates.push(`${contact.name}에서 다음 기수 강의를 문의했습니다.`);
  }
}

function closeWeek(state) {
  const career = state.career;
  const completedTurn = career.turn;
  state.cash -= CAREER_EXPENSE;
  career.current.expenses += CAREER_EXPENSE;
  career.turn++;
  const updates = [];
  for (const item of [...career.leads]) {
    if (item.stage === 'sent') {
      if (item.proposedFee && item.proposedFee > quoteLimit(career, item)) {
        const beyondBudget = item.proposedFee > (item.budget ?? item.fee);
        item.asked = true;
        item.askCount = (item.askCount ?? 0) + 1;
        item.stage = item.askCount >= 2 ? 'expired' : 'inquiry';
        item.due = career.turn + 1;
        item.reply = item.stage !== 'inquiry' ? '담당자가 금액을 합의하지 못해 이번 의뢰를 마감했습니다.' : beyondBudget
          ? `“이번 교육 예산은 ${item.budget ?? item.fee}만 원입니다. 그 범위에서 조정 가능한지 알려주세요.”`
          : `“예산 여유는 있지만 현재 과정의 범위로는 최대 ${quoteLimit(career, item)}만 원까지 검토할 수 있습니다.”`;
        delete item.proposedFee;
        updates.push(`${item.client} · ${item.reply}`);
        continue;
      }
      if (item.dialogue?.length && !item.scopeReady && !item.wordingDeferred) {
        item.wordingDeferred = true;
        item.stage = 'inquiry';
        item.due = career.turn + 1;
        item.reply = '“수강 대상에 어떤 활동을 진행할지, 시간과 범위를 한 번 더 확인해 주세요.”';
        delete item.proposedFee;
        updates.push(`${item.client} · 과정 조건을 다시 요청했습니다.`);
        continue;
      }
      if (item.proposedFee) {
        item.fee = item.proposedFee;
        delete item.proposedFee;
      }
      item.stage = 'booked';
      const occupied = new Set(career.leads.filter((entry) => entry !== item && entry.stage === 'booked').map((entry) => entry.due));
      item.due = career.turn;
      while (occupied.has(item.due)) item.due++;
      career.current.booked++;
      career.skills.sales += 3;
      updates.push(`${item.client} 출강 확정 · ${dateLabel(item.due)}`);
    } else if (item.stage === 'contacted') {
      if (item.monthly && !item.monthly.fit && !item.monthly.waiting) {
        item.monthly.waiting = true;
        item.budget = item.fee;
        updates.push(`${item.client}에서 운영안 조정을 요청했습니다. 조건을 맞춘 기본 과정으로 한 주 뒤 답을 받습니다.`);
        continue;
      }
      item.stage = 'inquiry';
      item.due = career.turn + 1;
      if (item.source === 'repeat') career.current.repeat++;
      updates.push(`${item.client}에서 ${item.source === 'repeat' ? '후속 과정' : '직접 보낸'} 제안에 회신했습니다.`);
    } else if (item.stage === 'checkin') {
      item.stage = 'complete';
      const known = career.contacts.find((contact) => contact.name === item.client);
      if (known && known.trust >= 70 && item.type !== 'enterprise') {
        const minutes = item.minutes ? item.minutes - (item.workshop ? 60 : 0) : 120;
        known.follow = { fee: item.baseFee ?? item.fee, minutes, type: item.type ?? 'company', expansion: item.expansion ?? null };
        if (career.turn < (known.nextWindow ?? 0)) updates.push(`${item.client}와 후속 방향을 합의했습니다. ${dateLabel(known.nextWindow)}부터 다음 기수 문의를 받을 수 있어요.`);
      }
    } else if (['inquiry', 'qualified'].includes(item.stage) && career.turn > item.due) {
      item.stage = 'expired';
      updates.push(`${item.client} 문의가 답변 기한을 넘겼습니다.`);
    } else if (item.stage === 'booked' && career.turn > item.due) {
      item.stage = 'expired';
      updates.push(`${item.client} 확정 일정에 출강하지 못했습니다.`);
    }
  }
  openFollowUps(career, updates);
  for (const source of Object.keys(channels)) {
    const inbound = addInbound(state, source);
    if (inbound) updates.push(`${sources[source]} 콘텐츠를 본 ${inbound.client}에서 강의를 문의했습니다.`);
  }
  expansionInbox(state, updates);
  growthClose(state, completedTurn, updates, lead);
  career.leads = career.leads.filter((item) => !['complete', 'expired', 'declined'].includes(item.stage) || career.turn - item.due <= 2
    || (item.taught && monthNumber(item.due) === monthNumber(completedTurn)));
  // Completed sessions can still receive a report for two weeks.
  for (const item of career.leads) if (item.stage === 'delivered' && career.turn > item.due + 2) item.stage = 'complete';
  career.booked = {};
  state.hours = CAREER_HOURS;
  state.news = updates.join(' ');
  if (weekNumber(completedTurn) === MONTH_WEEKS) {
    career.lastMonth = { number: monthNumber(completedTurn), ...career.current, cash: state.cash };
    state.phase = 'career-month';
    state.last = `${career.lastMonth.number}개월 차 활동을 마쳤습니다.`;
  } else state.last = `${dateLabel(career.turn)} 활동을 시작합니다.`;
}

function gainChannel(career, channel, gain) {
  career.channels[channel].audience += gain.audience;
  career.channels[channel].exposure += gain.exposure;
  career.current[channel].audience += gain.audience;
  career.current[channel].exposure += gain.exposure;
}

function activity(state, id) {
  const action = careerActions[id];
  const career = state.career;
  state.hours -= action.hours;
  state.cash += action.cash ?? 0;
  if (action.cash < 0) career.current.expenses -= action.cash;
  const channel = id.slice('career-'.length);
  const gain = channels[channel] ? contentYield(state, channel) : null;
  career.booked[id] = (career.booked[id] ?? 0) + 1;
  if (gain) {
    const total = career.channels[channel];
    gainChannel(career, channel, gain);
    if (gain.fresh) useMaterial(career, materialKey(channel));
    total.carry = Math.min(channels[channel].threshold * 3, total.carry + gain.exposure);
    if (channel === 'youtube') state.videos++;
    state.last = `${sources[channel]} ${channels[channel].audience} +${gain.audience}명 · 담당자 노출 +${gain.exposure}회${gain.fresh ? ' · 새 사례 사용' : ' · 기존 콘텐츠 재사용'}`;
    return;
  }
  switch (id) {
    case 'career-practice': {
      state.rehearsals++;
      if (career.booked[id] === 1) addMaterial(career, 'video');
      const reflected = useMaterial(career, 'feedback');
      if (reflected) career.skills.teaching += 3;
      state.last = reflected ? '현장 피드백을 반영해 리허설했습니다. 다음 강의의 진행이 좋아집니다.' : '영상에 쓸 예시를 연습했습니다. 강의력 개선에는 현장 피드백이 필요합니다.';
      break;
    }
    case 'career-public': state.reviews += 3; state.publicCount++; career.skills.teaching += 2;
      addMaterial(career, 'video'); addMaterial(career, 'text'); addMaterial(career, 'feedback'); state.last = '공개강의에서 후기 3건과 현장 피드백, 글·영상에 쓸 사례를 받았습니다.'; break;
    case 'career-write': state.articles++; state.sections++; addMaterial(career, 'text'); state.last = '블로그 글과 책 원고를 썼습니다. SNS에 올릴 새 사례를 확보했습니다.'; break;
    case 'career-book': state.books++; state.last = '책을 출간했습니다. 콘텐츠에 쓸 사례와 제안에 첨부할 자료가 늘었습니다.'; break;
    case 'career-outreach': {
      const client = prospects[state.profile.field][2];
      lead(career, 'outreach', client, 'contacted', 48, '지역 기관 대상 특강', career.turn + 1, { type: 'local' });
      career.lastRegionalMonth = monthNumber(career.turn);
      career.current.outreach++;
      career.skills.sales += 2;
      state.last = '지역 기관에 맞춤 제안서를 보냈습니다.';
      break;
    }
    case 'career-reconnect': {
      const client = reconnectContact(career);
      lead(career, 'repeat', client.name, 'contacted', 100, '다음 기수 실습', career.turn + 1);
      career.skills.response += 2;
      state.last = `${client.name} 담당자에게 다음 기수 교육을 제안했습니다.`;
      break;
    }
    case 'career-forum': {
      lead(career, 'outreach', '업계 포럼 운영팀', 'contacted', 140, `${state.profile.topic} 공개 특강과 질의응답`, career.turn + 1, { minutes: 60, type: 'forum' });
      career.current.outreach++;
      career.skills.sales += 3;
      state.last = '포럼 운영팀에 공개 특강을 제안했습니다.';
      break;
    }
  }
}

function addReputation(career, points) {
  career.reputation = standing(career).points + points;
  career.current.reputationGained = (career.current.reputationGained ?? 0) + points;
}

function finishClassroom(state, item, teaching, session) {
  const career = state.career;
  const planImpact = session.lesson ? Math.round(session.lesson.points * .65) + (session.lesson.prepared ? 2 : 0) : 0;
  const quality = Math.min(100, Math.max(0, teaching + session.learning + planImpact));
  item.stage = 'delivered';
  item.taught = true;
  item.rating = quality;
  if (session.lesson) item.lessonReview = { planImpact, incidentImpact: session.learning, notes: session.lesson.notes, ...lessonVoices(session.lesson, item) };
  item.due = career.turn;
  state.cash += item.fee;
  const before = standing(career);
  const points = quality >= 75 ? 8 : quality >= 65 ? 6 : 4;
  addReputation(career, points);
  const after = standing(career);
  career.totalDelivered++;
  career.current.delivered++;
  career.current.income += item.fee;
  career.current.highestFee = Math.max(career.current.highestFee ?? 0, item.fee);
  career.current.bySource[item.source] = (career.current.bySource[item.source] ?? 0) + 1;
  const reviews = quality >= 75 ? 4 : quality >= 65 ? 3 : 2;
  state.reviews += reviews;
  if (item.type !== 'own') {
    const known = career.contacts.find((contact) => contact.name === item.client);
    const trust = Math.max(0, Math.min(100, (known?.trust ?? 48) + 5 + Math.floor(quality / 15) + session.trust));
    const nextWindow = career.turn + courseInterval(item.type);
    if (known) Object.assign(known, { trust, nextWindow, type: item.type ?? 'company' });
    else career.contacts.push({ name: item.client, trust, nextWindow, type: item.type ?? 'company' });
  }
  finishGrowthJob(career, item);
  addMaterial(career, 'feedback');
  if (item.plan) addMaterial(career, 'video');
  const promotion = after.name !== before.name ? ` ${after.name} 단계에 올랐어요. 새 기본 강사료가 ${after.bonus - before.bonus}만 원 높아집니다.` : '';
  state.phase = 'career';
  career.session = null;
  const take = item.lessonReview ? ` 수강생 후기 “${item.lessonReview.participant}”` : '';
  state.last = `${session.last} ${item.client} 출강 완료 · 평가 ${quality}점 · 입금 ${item.fee}만 원 · 후기 ${reviews}건 · 명성 +${points}.${promotion}${take}`;
}

function service(state, id, value) {
  const [op, key] = id.split(':');
  const career = state.career;
  const item = career.leads.find((entry) => entry.id === key);
  const action = item && leadChoices(state, item).find((entry) => entry.op === op);
  if (!action || state.hours < action.hours) return false;
  if (op === 'negotiate' && (!Number.isSafeInteger(value) || value < 1 || value > 1000)) return false;
  if (op === 'prepare' && !validLessonPlan(value, lessonRequest(item).total)) return false;
  state.hours -= action.hours;
  if (op === 'prepare') {
    item.plan = structuredClone(value);
    state.last = `${item.client} 강의 순서와 실습을 준비했습니다. 출강하면 수강생 반응에 적용됩니다.`;
  } else if (op === 'decline') {
    const withdrawing = item.stage === 'sent';
    item.stage = 'declined';
    item.due = career.turn;
    delete item.proposedFee;
    career.current.declined = (career.current.declined ?? 0) + 1;
    state.last = withdrawing ? `${item.client}에 보낸 제안을 철회했습니다.` : `${item.client} 의뢰를 정중히 거절했습니다. 일정과 생활비 통장에는 변동이 없습니다.`;
  } else if (op === 'condition') {
    item.asked = true;
    item.scopeReady = true;
    item.stage = 'qualified';
    item.reply = `“예산은 ${item.budget ?? item.fee}만 원입니다. ${item.monthly?.concern ?? `참가자가 ‘${item.target}’을 실제 업무에서 써볼 수 있으면 좋겠습니다.`}”`;
    career.skills.response++;
    state.last = `${item.client}와 조건을 확인했습니다. ${item.reply}`;
  } else if (op === 'negotiate') {
    item.proposedFee = value;
    item.stage = 'sent';
    career.skills.response += 2;
    state.last = `${item.client}에 ${value}만 원을 역제안했습니다. 주간 마감 때 답장이 옵니다.`;
  } else if (op === 'quote' || op === 'workshop') {
    item.workshop = op === 'workshop';
    if (item.workshop) {
      item.fee += WORKSHOP_EXTRA;
      if (item.minutes) item.minutes += 60;
    }
    item.stage = 'sent';
    career.skills.response += 2;
    career.skills.sales += item.workshop ? 3 : 2;
    state.last = `${item.client}와 교육 조건을 확인하고 ${item.workshop ? '실습형' : '기본'} 과정 ${item.fee}만 원을 제안했습니다.`;
  } else if (op === 'teach') {
    const trip = travelFor(career, item);
    const teamFee = item.type === 'enterprise' ? ASSISTANT_FEE : 0;
    state.cash -= trip.cost + teamFee;
    career.current.expenses += trip.cost + teamFee;
    if (teamFee) career.current.growthCosts = (career.current.growthCosts ?? 0) + teamFee;
    beginClassroom(state, item);
    if (trip.cost) state.last += ` ${trip.label}을 반영했습니다.`;
    if (teamFee) state.last += ` 보조강사가 다른 분반을 맡았습니다. 진행비 ${teamFee}만 원.`;
  } else {
    item.stage = 'checkin';
    career.skills.response += 3;
    addMaterial(career, 'text');
    const known = career.contacts.find((contact) => contact.name === item.client);
    if (known) known.trust = Math.min(100, known.trust + 9);
    state.last = `${item.client}에 결과와 다음 과정 제안을 보냈습니다.`;
  }
  return true;
}

export function careerStep(state, id, teaching, price) {
  if (id === 'career-start') return enterCareer(state);
  if (state.phase === 'career-live') {
    const session = state.career.session;
    const item = state.career.leads.find((entry) => entry.id === session.lead);
    if (session.lesson?.mode === 'agenda') {
      if (!respondInAgenda(session, item, id)) return false;
      state.last = session.last;
      if (session.lesson.mode === 'incident' && session.turn === 1) lockClosingIncident(state);
      if (session.lesson.index === 4) finishClassroom(state, item, teaching, session);
      return true;
    }
    if (!id.startsWith('incident:') || !respondInClassroom(session, id.slice('incident:'.length))) return false;
    state.last = session.last;
    if (session.lesson) session.lesson.mode = 'agenda';
    else if (session.turn === 2) finishClassroom(state, item, teaching, session);
    else lockClosingIncident(state);
    return true;
  }
  if (state.phase === 'career-month' && id === 'next-month') {
    state.career.brief = localBrief(state.profile, monthNumber(state.career.turn));
    state.career.current = ledger();
    state.phase = 'career';
    state.last = `${monthNumber(state.career.turn)}개월 차를 시작합니다. 기존 담당자와 예약 일정을 이어받았습니다.`;
    return true;
  }
  if (state.phase !== 'career') return false;
  if (id === 'career-advance') { closeWeek(state); return true; }
  if (id.startsWith('life-')) return lifestyleStep(state, id);
  if (id.startsWith('growth-')) return growthStep(state, id, standing(state.career).points, lead);
  if (id.startsWith('monthly-')) return monthlyStep(state, id);
  if (id.startsWith('studio-')) return studioStep(state, id, teaching);
  if (id.includes(':')) return service(state, id, price);
  if (activityBlock(state, id)) return false;
  activity(state, id);
  return true;
}

export function careerLegal(state, teaching) {
  if (state.phase === 'career-live' && state.career.session.lesson?.mode === 'agenda') return agendaActions(state.career.session).filter((item) => item.cost <= state.career.session.remaining).map((item) => ({ id: item.id, label: item.label, idle: item.id === 'agenda-steady' }));
  if (state.phase === 'career-live') return incidentActions(state.career.session).filter((item) => item.minutes <= state.career.session.remaining).map((item) => ({ id: `incident:${item.id}`, label: item.label, idle: item.id === 'record' || item.id === 'use-answer' }));
  if (state.phase === 'career-month') return [{ id: 'next-month', label: '다음 달 시작', idle: true }];
  const regular = Object.entries(careerActions).filter(([id]) => !activityBlock(state, id)).map(([id, action]) => ({ id, label: action.label, idle: false }));
  const inbox = state.career.leads.flatMap((item) => leadChoices(state, item).filter((action) => state.hours >= action.hours).map((action) => ({ id: `${action.op}:${item.id}`, label: action.label, idle: false })));
  const studio = studioChoices(state, teaching).filter((item) => !item.blocked).map((item) => ({ id: item.id, label: item.label, idle: false }));
  const monthly = monthlyChoices(state).filter((item) => !item.blocked).map((item) => ({ id: item.id, label: item.label, idle: false }));
  const decor = lifestyleChoices(state).filter((item) => item.id && !item.blocked).map((item) => ({ id: item.id, label: item.label, idle: false }));
  const growth = growthChoices(state, standing(state.career).points).filter((item) => !item.blocked).map((item) => ({ id: item.id, label: item.label, idle: false }));
  return [...regular, ...inbox, ...studio, ...monthly, ...decor, ...growth, { id: 'career-advance', label: '이번 주 마감', idle: true }];
}
