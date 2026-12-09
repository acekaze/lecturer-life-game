import { bookedFees, followLegal, followStep } from './follow.mjs';
import { careerLegal, careerStep } from './campaign.mjs';

export const LIMIT = 10;
export const WEEK_HOURS = 12;
export const WEEK_EXPENSE = 8;

export const fields = {
  communication: { topic: '직장인 대화법', audience: '신입사원', outcome: '핵심부터 1분 안에 보고한다', issue: '자기 상황에 맞는 보고 사례를 떠올리기 어려웠어요.', revision: '실제 업무 상황을 먼저 보여주고 보고 순서를 함께 짠다.', live: '신입사원 몇 명이 첫 문장을 쓰지 못하고 있습니다.', closing: '한 참가자가 다른 부서의 사례에도 같은 순서를 쓰면 되냐고 묻습니다.', local: '지역 일자리센터', company: '중견기업 신입사원 교육팀' },
  tools: { topic: '엑셀 데이터 정리', audience: '사무직 실무자', outcome: '뒤섞인 표를 정리해 보고용 표로 바꾼다', issue: '실습 파일을 열고 첫 단계까지 가는 데 시간이 걸렸어요.', revision: '완성 예시를 먼저 보여주고 첫 조작을 함께 해 본다.', live: '몇 명이 실습 파일을 제대로 열지 못했습니다.', closing: '실습이 끝난 사람과 시작도 못 한 사람이 섞여 있습니다.', local: '지역 디지털배움터', company: '유통기업 업무혁신팀' },
  culture: { topic: '작은 화분 만들기', audience: '직장인 초보자', outcome: '책상에 놓을 화분을 만들고 관리한다', issue: '재료를 고르는 데 시간이 걸려 마무리가 급했어요.', revision: '재료를 한 세트씩 미리 준비하고 완성 샘플을 돌려 본다.', live: '두 테이블에서 재료를 고르느라 진도가 늦어집니다.', closing: '완성품은 나왔지만 창가가 없는 자리에서 어떻게 키울지 질문이 나옵니다.', local: '동네 평생학습관', company: '기업 구성원 워크숍 운영팀' },
};

export const defaultProfile = { name: '한서윤', character: 'woman', field: 'communication', experience: 'new', topic: fields.communication.topic, audience: fields.communication.audience, outcome: fields.communication.outcome };

export const actions = {
  practice: { lane: 'teach', label: '수업을 배우고 연습하기', hours: 3, max: 2, hint: '리허설을 하며 설명 순서와 시간을 점검합니다.' },
  public: { lane: 'teach', label: '소규모 공개강의 열기', hours: 5, cash: -6, max: 1, hint: '모집한 사람 앞에서 강의하고, 후기와 개선할 점을 받습니다.' },
  revise: { lane: 'teach', label: '피드백으로 교안 고치기', hours: 3, max: 1, hint: '참가자가 어려워한 부분을 수정해 다음 강의에 씁니다.' },
  write: { lane: 'publish', label: '전문 글과 책 원고 쓰기', hours: 3, max: 2, hint: '블로그 글 한 편과 책 원고 한 꼭지를 작성합니다.' },
  social: { lane: 'publish', label: 'SNS에 강의 알리기', hours: 2, max: 1, hint: '강의 주제나 모집 소식을 알려 공개강의 신청 후보를 모읍니다.' },
  video: { lane: 'publish', label: '유튜브에 시강 올리기', hours: 3, max: 1, hint: '리허설한 부분을 짧게 찍어 제안에 첨부할 영상으로 만듭니다.' },
  book: { lane: 'publish', label: '첫 책 출간하기', hours: 4, cash: -25, max: 1, hint: '원고 세 꼭지를 모아 작은 실용서를 냅니다. 제안에 책을 붙일 수 있습니다.' },
  local: { lane: 'pitch', label: '지역 기관에 제안하기', hours: 3, max: 1, hint: '강의안과 지금 가진 자료를 지역 기관에 보냅니다. 다음 주에 답을 받습니다.' },
  localClass: { lane: 'pitch', label: '지역 기관 강의하기', hours: 5, cash: 32, max: 1, hint: '첫 유료 강의를 진행하고 기관 출강 이력과 현장 피드백을 받습니다.' },
  company: { lane: 'pitch', label: '기업교육 담당자에게 제안하기', hours: 3, max: 1, hint: '담당자에게 강의안과 관련 증빙을 보냅니다. 다음 주에 답을 받습니다.' },
  tailor: { lane: 'pitch', label: '담당자와 협의하고 교안 맞추기', hours: 3, max: 1, hint: '대상, 인원, 현장의 과제를 물어보고 실습과 시간을 고칩니다.' },
  deliver: { lane: 'pitch', label: '첫 기업강의 진행하기', hours: 4, max: 1, hint: '기업 현장으로 이동합니다. 준비한 강의안으로 돌발 상황에 대응합니다.' },
};

export function newGame(seed = 1) {
  return { seed, phase: 'setup', profile: null, week: 1, hours: WEEK_HOURS, cash: 60,
    rehearsals: 0, publicCount: 0, localCount: 0, feedback: 0, revisions: 0, reviews: 0,
    articles: 0, videos: 0, sections: 0, books: 0, readers: 0,
    localReply: null, companyReply: null, localOffer: false, companyWeek: 0, tailored: false,
    booked: {}, history: [], news: '', last: '', liveTurn: 0, score: null, liveChoices: [], follow: null, career: null };
}

export function abilities(state) {
  const grow = (base, points) => base + Math.round((100 - base) * points / (48 + points));
  return {
    teaching: grow(43 + Math.min(state.rehearsals, 4) * 4 + Math.min(state.revisions, 3) * 6 + (state.localCount ? 4 : 0), state.career?.skills.teaching ?? 0),
    response: grow(25 + (state.tailored ? 12 : 0), (state.follow?.response ?? 0) + (state.career?.skills.response ?? 0)),
    sales: grow(20 + (state.profile?.experience === 'experienced' ? 7 : 0) + (state.localCount ? 8 : 0) + (state.companyWeek ? 10 : 0), (state.follow?.sales ?? 0) + (state.career?.skills.sales ?? 0)),
  };
}

export function start(state, profile = defaultProfile) {
  if (state.phase !== 'setup') return false;
  state.profile = { ...profile };
  state.phase = 'work';
  state.last = '첫 강의 주제를 정했습니다. 이번 주에 할 일을 고르세요.';
  return true;
}

function companyProof(state) {
  return state.rehearsals >= 1 && (
    (state.localCount > 0 && (state.reviews >= 3 || state.videos > 0)) ||
    (state.books > 0 && state.reviews >= 3) ||
    (state.reviews >= 5 && state.videos > 0 && state.articles > 0) ||
    (state.profile.experience === 'experienced' && state.videos > 0 && state.articles > 0)
  );
}

export function unavailable(state, id) {
  const action = actions[id];
  if (state.phase !== 'work' || !action) return '지금은 할 수 없어요.';
  if (id === 'revise' && !state.feedback) return '공개강의나 기관 강의에서 피드백을 받으면 할 수 있어요.';
  if (['public', 'video'].includes(id) && !state.rehearsals) return '먼저 한 차례 리허설하세요.';
  if (id === 'book' && (state.books || state.sections < 3)) return state.books ? '첫 책을 출간했어요.' : `원고 ${3 - state.sections}꼭지가 더 필요해요.`;
  if (id === 'local' && (state.localReply || state.localOffer || state.localCount)) return state.localReply ? '지역 기관의 답장을 기다리는 중이에요.' : '지역 기관 일정이 정해졌어요.';
  if (id === 'localClass' && !state.localOffer) return '지역 기관이 제안을 수락하면 할 수 있어요.';
  if (id === 'company' && (state.companyReply || state.companyWeek)) return state.companyReply ? '기업의 답장을 기다리는 중이에요.' : '기업강의 일정이 정해졌어요.';
  if (id === 'tailor' && (!state.companyWeek || state.tailored)) return state.tailored ? '기업 담당자와 이미 협의했어요.' : '기업강의 일정이 정해지면 할 수 있어요.';
  if (id === 'deliver' && (!state.companyWeek || state.week < state.companyWeek)) return state.companyWeek ? `${state.companyWeek}주 차에 강의합니다.` : '기업강의 일정이 정해지면 할 수 있어요.';
  if ((state.booked[id] ?? 0) >= action.max) return '이번 주에는 여기까지예요.';
  if (state.hours < action.hours) return `시간 ${action.hours - state.hours}시간이 더 필요해요.`;
  if (action.cash < 0 && state.cash < -action.cash) return `비용 ${-action.cash}만 원이 필요해요.`;
  return '';
}

export function advance(state) {
  state.cash -= WEEK_EXPENSE;
  state.week++;
  state.hours = WEEK_HOURS;
  state.booked = {};
  const updates = [];
  if (state.localReply) {
    state.localOffer = state.localReply.accepted;
    updates.push(state.localOffer ? '지역 기관에서 강의 일정을 잡자고 답장이 왔어요.' : '지역 기관에서 시강 영상이나 참가자 후기를 추가로 요청했어요. 자료를 보완해 다시 제안할 수 있습니다.');
    state.localReply = null;
  }
  if (state.companyReply) {
    if (state.companyReply.accepted) {
      state.companyWeek = Math.min(state.week + 1, LIMIT);
      updates.push(`기업강의가 ${state.companyWeek}주 차로 확정됐어요. 현장 전에 담당자와 협의할 수 있습니다.`);
    } else updates.push('기업 담당자가 유사 강의 경험이나 대상에 맞는 샘플을 더 요청했어요. 자료를 보완해 다시 제안할 수 있습니다.');
    state.companyReply = null;
  }
  state.news = updates.join(' ');
  if (state.week > LIMIT) {
    state.phase = 'result';
    state.last = state.companyWeek ? '기업강의 일정에 출강하지 못한 채 10주가 지났어요.' : '10주 동안 기업강의 일정을 잡지 못했어요.';
  } else state.last = `${state.week}주 차가 시작됐어요. 생활비 ${WEEK_EXPENSE}만 원을 반영했습니다.`;
}

function work(state, id) {
  const action = actions[id];
  const field = fields[state.profile.field];
  state.hours -= action.hours;
  state.cash += action.cash ?? 0;
  state.booked[id] = (state.booked[id] ?? 0) + 1;
  switch (id) {
    case 'practice':
      state.rehearsals++;
      return '도입 설명을 줄이고 실습 시간을 확보했어요.';
    case 'public': {
      const people = 4 + Math.min(6, state.readers);
      const reviews = Math.min(people, 2 + Math.min(3, state.rehearsals + state.revisions));
      state.publicCount++;
      state.reviews += reviews;
      state.feedback++;
      state.readers = Math.max(0, state.readers - 3);
      return `신청 ${people + 2}명, 참석 ${people}명, 후기 ${reviews}건. “${field.issue}”`;
    }
    case 'revise':
      state.feedback--;
      state.revisions++;
      return `교안 수정 완료. ${field.revision}`;
    case 'write':
      state.articles++;
      state.sections++;
      state.readers++;
      return '블로그에 올릴 글 한 편과 책 원고 한 꼭지를 썼어요.';
    case 'social':
      state.readers += state.articles > 0 ? 3 : 1;
      return state.articles > 0 ? '전문 글과 강의 안내를 공유했어요. 신청 후보가 3명 늘었습니다.' : '강의 주제를 알렸어요. 신청 후보 한 명이 관심을 보였습니다.';
    case 'video':
      state.videos++;
      state.readers += 2;
      return '시범 강의 영상을 유튜브에 올렸어요. 제안서에 첨부할 수 있습니다.';
    case 'book':
      state.books++;
      return '첫 책을 냈어요. 기관과 기업에 전문 분야를 보여줄 수 있습니다.';
    case 'local':
      state.localReply = { accepted: state.rehearsals > 0 && (state.reviews >= 3 || state.videos > 0 || state.books > 0) };
      return `${field.local}에 지금 가진 자료로 제안했어요.`;
    case 'localClass':
      state.localOffer = false;
      state.localCount++;
      state.feedback++;
      state.reviews += 3;
      return '지역 기관에서 첫 유료 강의를 진행했어요. 출강 이력과 후기 3건을 받았습니다.';
    case 'company':
      state.companyReply = { accepted: companyProof(state) };
      return `${field.company}에 제안서와 증빙을 보냈어요.`;
    case 'tailor':
      state.tailored = true;
      return '담당자와 수강자 수준을 맞췄어요. 기업 상황에 맞는 실습을 교안에 넣었습니다.';
    case 'deliver':
      state.phase = 'live';
      state.score = abilities(state).teaching + (state.tailored ? 9 : 0);
      return '첫 기업강의 시작. 수강생 반응을 살펴보고 진행을 정하세요.';
    default:
      return '';
  }
}

export const liveActions = [
  [{ id: 'demo', label: '예시를 함께 풀고 실습을 다시 연다' }, { id: 'keep', label: '설명은 마치고 질문 시간에 돕는다' }],
  [{ id: 'adapt', label: '실제 업무 사례로 바꿔 함께 답을 찾는다' }, { id: 'finish', label: '원래 계획대로 마치고 자료로 답한다' }],
];

export function step(state, id, quality) {
  if (id === 'career-start' || state.phase.startsWith('career')) return careerStep(state, id, abilities(state).teaching, quality);
  if (state.phase === 'follow' || id === 'continue') return followStep(state, id, quality);
  if (id === 'start') return start(state);
  if (state.phase === 'live') {
    const index = liveActions[state.liveTurn].findIndex((choice) => choice.id === id);
    if (index < 0) return false;
    if (state.liveTurn === 0) state.score += index === 0 ? (state.revisions ? 9 : 4) : 2;
    else state.score += index === 0 ? (state.tailored ? 10 : 4) : 5;
    state.liveChoices.push(id);
    state.liveTurn++;
    if (state.liveTurn === liveActions.length) {
      state.phase = 'result';
      state.score = Math.min(100, state.score);
      state.cash += 75;
      state.last = '첫 기업강의를 마치고 담당자 평가와 강의료 75만 원을 받았어요.';
    } else state.last = id === 'demo' ? '예시를 함께 풀자 참가자들이 다시 실습을 시작했어요.' : '설명을 예정대로 마쳤어요. 아직 실습을 시작하지 못한 참가자가 있습니다.';
    return true;
  }
  if (state.phase !== 'work') return false;
  if (id === 'advance') { advance(state); return true; }
  if (unavailable(state, id)) return false;
  state.last = work(state, id);
  state.history.push({ week: state.week, id, result: state.last });
  return true;
}

export function legalActions(state) {
  if (state.phase.startsWith('career')) return careerLegal(state, abilities(state).teaching);
  if (state.phase === 'setup') return [{ id: 'start', label: '강사로 시작하기', idle: true }];
  if (state.phase === 'live') return liveActions[state.liveTurn].map((item, index) => ({ ...item, idle: index === 1 }));
  if (state.phase === 'follow') return followLegal(state);
  if (state.phase === 'result' || state.phase === 'follow-result') return [];
  return [...Object.entries(actions).filter(([id]) => !unavailable(state, id)).map(([id, action]) => ({ id, label: action.label, idle: false })), { id: 'advance', label: '이번 주 마감', idle: true }];
}

export function status(state) {
  if (state.phase === 'follow-result') return bookedFees(state.follow) ? 'won' : 'lost';
  if (state.phase !== 'result') return 'playing';
  return state.score >= 70 ? 'won' : 'lost';
}
