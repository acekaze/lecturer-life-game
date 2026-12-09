import { setupLesson } from './lesson.mjs';
import { offlineIncidents } from './incident-library.mjs';

const incidents = {
  screen: {
    title: '화면을 띄울 수 없다',
    situation: '강의장 화면이나 접속이 작동하지 않습니다. 수강생은 실습을 시작하지 못한 채 기다리고 있습니다.',
    goal: '원래 학습 목표를 살리면서 대기 시간을 줄인다.',
    choices: [
      { id: 'offline', label: '핵심 예시를 화이트보드로 전환한다', minutes: 7, learning: 6, trust: 3, result: '화면 없이도 핵심 예시를 보고 첫 단계를 연습했습니다.' },
      { id: 'pairs', label: '짝에게 상황을 설명하고 종이에 첫 결과를 만들게 한다', minutes: 12, learning: 10, trust: 2, result: '참가자들이 종이로 첫 결과를 만들었습니다. 두 번째 연습에 쓸 시간은 줄었습니다.' },
      { id: 'repair', label: '담당자에게 장비 교체를 부탁하고 기다린다', minutes: 16, learning: 2, trust: -2, result: '장비를 교체했지만 대기 시간이 길어져 실습 분량을 줄였습니다.' },
    ],
  },
  levels: {
    title: '수강생마다 실습 속도가 다르다',
    situation: '앞자리 수강생은 이미 다음 단계로 갔고, 일부는 첫 단계부터 다시 설명해 달라고 합니다.',
    goal: '초보자가 첫 결과를 내도록 돕고, 이미 마친 사람에게는 계속할 일을 준다.',
    choices: [
      { id: 'demo', label: '첫 예제를 다시 보여주고 모두 같은 속도로 진행한다', minutes: 7, learning: 4, trust: 3, result: '첫 단계는 따라왔습니다. 빨리 마친 사람에게는 추가 도전이 부족했습니다.' },
      { id: 'split', label: '기본 과제와 도전 과제로 나눠 각자 작업하게 한다', minutes: 15, learning: 12, trust: 2, result: '초보자는 기본 결과물을 만들었고, 경험자는 자기 상황에 적용했습니다.' },
      { id: 'buddy', label: '완료한 사람과 막 시작한 사람을 짝지어 결과를 비교한다', minutes: 11, learning: 8, trust: 4, result: '짝끼리 방법을 확인했습니다. 혼자 해결해야 할 부분은 다음 과제로 기록했습니다.' },
    ],
  },
  pushback: {
    title: '현업에 쓸 일이 없다는 질문이 나온다',
    situation: '한 참가자가 지금 사례는 우리 부서에서 쓰기 어렵다고 말합니다. 교육담당자도 답을 기다립니다.',
    goal: '반론을 받아들이고 교육 목적에 맞게 사례를 조정한다.',
    choices: [
      { id: 'real-case', label: '어떤 업무인지 확인하고 그 상황을 새 예시로 쓴다', minutes: 12, learning: 9, trust: 5, result: '현장에서 나온 사례로 연습했습니다. 담당자는 업무 연관성이 좋아졌다고 평가했습니다.' },
      { id: 'scope', label: '오늘 범위를 설명하고 적용할 수 있는 첫 단계만 다룬다', minutes: 6, learning: 5, trust: 2, result: '수업 범위를 다시 합의했습니다. 더 복잡한 적용은 후속 질문으로 받았습니다.' },
      { id: 'later', label: '질문을 적어 두고 기존 실습을 계속한다', minutes: 3, learning: 2, trust: -1, result: '진도는 유지했습니다. 해당 참가자는 자기 업무에 어떻게 적용할지 답을 기다립니다.' },
    ],
  },
  time: {
    title: '예정보다 일찍 마쳐야 한다',
    situation: '담당자가 다음 일정 때문에 강의를 일찍 끝내 달라고 요청했습니다. 아직 결과물을 확인하지 못했습니다.',
    goal: '꼭 확인할 결과를 하나 골라 약속한 시간에 끝낸다.',
    choices: [
      { id: 'one-check', label: '설명을 줄이고 참가자마다 결과 하나만 확인한다', minutes: 6, learning: 7, trust: 4, result: '모든 내용을 다루기는 어려웠지만 참가자가 핵심 목표를 했는지 확인했습니다.' },
      { id: 'send', label: '핵심 사례를 정리해 주고 확인은 후속 자료로 보낸다', minutes: 4, learning: 4, trust: 3, result: '정해진 시간에 마쳤고 담당자에게 후속 확인 방법을 전달했습니다.' },
      { id: 'keep', label: '예정한 나머지 차례를 그대로 진행한다', minutes: 10, learning: 5, trust: -2, result: '준비한 내용을 마쳤지만 담당자 요청에 맞춘 마무리가 약했습니다.' },
    ],
  },
  transfer: {
    title: '참가자가 다음 날 쓸 방법을 묻는다',
    situation: '결과물은 나왔습니다. 참가자가 누구와 언제 이 방법을 써야 하는지 구체적으로 묻습니다.',
    goal: '참가자가 다음 실제 업무에서 해볼 일을 정하게 한다.',
    choices: [
      { id: 'transfer', label: '다음 업무의 시간과 상황을 적고 짝과 공유하게 한다', minutes: 10, learning: 8, trust: 4, result: '참가자가 다음 업무에서 적용할 때와 장소를 정했습니다.' },
      { id: 'recap', label: '재사용할 수 있는 한 장짜리 순서표를 정리한다', minutes: 6, learning: 6, trust: 2, result: '핵심 순서를 정리했습니다. 적용할 구체적인 업무는 참가자가 정해야 합니다.' },
      { id: 'more', label: '한 번 더 실습하고 결과를 짝과 비교한다', minutes: 15, learning: 11, trust: 1, result: '반복으로 결과물은 좋아졌습니다. 다음 업무에 연결할 계획을 적는 시간은 줄었습니다.' },
    ],
  },
};

export function beginClassroom(state, item) {
  const kind = item.expansion === 'ai' ? 'screen' : item.expansion === 'facilitation' ? 'pushback'
    : (state.profile.field === 'tools' ? ['screen', 'levels'] : ['levels', 'pushback'])[Number(item.id) % 2];
  const lesson = setupLesson(item);
  state.phase = 'career-live';
  state.career.session = {
    lead: item.id, kind, turn: 0, remaining: lesson.spare, lesson, learning: 0, trust: 0, last: '',
    incidentSource: 'library', authored: offlineIncidents(state, item),
  };
  state.news = '';
  state.last = `${item.client} 강의를 시작했습니다. 구성한 순서대로 진행하며 수강생 반응을 살피세요.`;
}

export function incidentFor(session) {
  const closing = session.closingSlot ?? (session.remaining < 15 ? 'short' : 'closing');
  if (session.authored) return session.authored[session.turn === 0 ? 'opening' : closing];
  if (session.turn === 0) return incidents[session.kind];
  return incidents[closing === 'short' ? 'time' : 'transfer'];
}

export function incidentActions(session) {
  if (session.dialogue?.length) {
    const best = Math.max(...session.dialogue.map((item) => signalCount(item.signals)));
    return [{ id: 'use-answer', label: '이 대화대로 수업 진행하기', minutes: 0, learning: [1, 4, 8, 12][best], trust: [0, 1, 3, 5][best], result: session.dialogue.at(-1).reaction }];
  }
  return [...incidentFor(session).choices, { id: 'record', label: '질문을 기록하고 지금 분량에서 마무리한다', minutes: 0, learning: 1, trust: 0, result: '진도를 마무리했습니다. 더 다루지 못한 내용은 후속 안내가 필요합니다.' }];
}

export function respondInClassroom(session, id) {
  const chosen = incidentActions(session).find((item) => item.id === id);
  if (!chosen || chosen.minutes > session.remaining) return false;
  session.remaining -= chosen.minutes;
  session.learning += chosen.learning;
  session.trust += chosen.trust;
  session.last = chosen.result;
  session.turn++;
  delete session.dialogue;
  return true;
}

const clean = (value, limit) => {
  if (typeof value !== 'string' || /https?:\/\/|```/i.test(value)) return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, limit);
};

export function validIncidentPack(pack) {
  if (!pack || typeof pack !== 'object') return false;
  const entries = ['opening', 'closing', 'short'].map((key) => pack[key]);
  return entries.every((row) => row && clean(row.title, 55) === row.title && clean(row.situation, 230) === row.situation && clean(row.goal, 115) === row.goal
    && (row.priority === undefined || Boolean(clean(row.priority, 50)))
    && Array.isArray(row.choices) && row.choices.length === 3 && row.choices.every((item, i) => item && item.id === ['quick', 'measured', 'handsOn'][i]
      && [3, 5, 6, 9, 10, 14].includes(item.minutes) && Number.isSafeInteger(item.learning) && item.learning >= 0 && item.learning <= 12
      && Number.isSafeInteger(item.trust) && item.trust >= 0 && item.trust <= 5 && Boolean(clean(item.label, 105)) && Boolean(clean(item.result, 180))));
}

export function normalizeDialogue(raw) {
  const reaction = clean(raw?.reaction, 230);
  const signals = raw?.signals;
  if (!reaction || !signals || !['listens', 'nextStep', 'respectsConstraint'].every((key) => typeof signals[key] === 'boolean')) return null;
  return { reaction, signals: { listens: signals.listens, nextStep: signals.nextStep, respectsConstraint: signals.respectsConstraint } };
}

export const signalCount = (signals) => Number(signals.listens) + Number(signals.nextStep) + Number(signals.respectsConstraint);

export function validDialogue(rows) {
  return Array.isArray(rows) && rows.length <= 2 && rows.every((row) => row && typeof row.answer === 'string' && row.answer.length > 0 && row.answer.length <= 500 && Boolean(normalizeDialogue(row)));
}

