import { abilities, actions, defaultProfile, fields, legalActions, LIMIT, liveActions, newGame, start, status, step, unavailable, WEEK_EXPENSE } from './rules.mjs';
import { bookedFees, followActions, FOLLOW_WEEKS, followUnavailable } from './follow.mjs';
import { assembleDraft, draftFor } from './drafts.mjs';
import { CAREER_EXPENSE, dateLabel, monthNumber, useDialogue } from './campaign.mjs';
import { renderCareerOverview, renderCareerPanel, renderClassroom, renderMonth } from './career-ui.mjs';
import { incidentFor } from './interactions.mjs';
import { practiceTips, responseFor } from './local-responses.mjs';
import { blocks, lessonRequest, methods, plannedMinutes, suggestedLesson, validLessonPlan } from './lesson.mjs';
import { readSave, SAVE_KEY, writeSave } from './save.mjs';
import { drawRoom } from './room.js';
import { growthProgress } from './growth.mjs';

const el = (id) => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-lane]')];
const form = el('profile');
const list = el('action-list');
const formText = ['topic', 'audience', 'outcome'];
const chapterTabs = [...document.querySelectorAll('.trail > span')];
const laneLabels = { teach: '강의와 연습', publish: '글과 홍보', pitch: '제안과 출강' };
const laneTitles = { teach: '다음 강의를 준비한다', publish: '내 분야를 알린다', pitch: '강의할 곳을 찾는다' };
const chapterLabels = ['1장 · 첫 강의 준비', '2장 · 기관에 제안하기', '3장 · 첫 기업강의', '4장 · 다음 출강 만들기'];
const seed = Number(new URLSearchParams(location.search).get('seed') ?? 1);
const baseline = Number.isSafeInteger(seed) ? seed : 1;
let state = newGame(baseline);
let lane = 'teach';
let composing = null;
let saveEpoch = 0;
let saveStamp = null;
let saveEnabled = false;
let saveTail = Promise.resolve();
let negotiating = null;
let planning = null;
let coaching = null;

const radio = () => form.elements.character.value;
const characterName = (character) => character === 'man' ? '한서준' : '한서윤';

function updateExample() {
  const example = fields[el('field').value];
  for (const key of formText) {
    const input = el(key);
    if (!input.value.trim() || Object.values(fields).some((field) => field[key] === input.value)) input.value = example[key];
  }
}

el('field').addEventListener('change', updateExample);
for (const id of formText) el(id).addEventListener('input', () => el(id).setCustomValidity(''));
for (const choice of form.querySelectorAll('input[name="character"]')) {
  choice.addEventListener('change', () => {
    el('name').placeholder = characterName(radio());
    drawRoom(radio(), state);
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  for (const id of formText) {
    const input = el(id);
    if (!input.value.trim()) {
      input.setCustomValidity('한 글자 이상 입력해 주세요.');
      input.reportValidity();
      return;
    }
  }
  const profile = {
    name: el('name').value.trim() || characterName(radio()), character: radio(), field: el('field').value,
    topic: el('topic').value.trim(), audience: el('audience').value.trim(), outcome: el('outcome').value.trim(), experience: el('experience').value,
  };
  const previous = readSave();
  if (previous.stamp !== null && !window.confirm('새 게임을 시작하면 이 브라우저의 기존 저장을 새 진행으로 바꿉니다. 계속할까요?')) return;
  enableSave(previous);
  start(state, profile);
  render();
  if (saveEnabled) queueSave();
  else saveMessage('이 브라우저에서는 저장할 수 없어요. 현재 화면에서는 계속 플레이할 수 있습니다.');
  window.scrollTo(0, 0);
  document.querySelector('[data-ga-action="practice"]').focus({ preventScroll: true });
});

for (const tab of tabs) tab.addEventListener('click', () => {
  lane = tab.dataset.lane;
  renderPanel();
  if (window.matchMedia('(max-width: 665px)').matches) el('paper').scrollIntoView({ block: 'nearest' });
});

function buttonFor(id, label, cost, hint, blocked = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action';
  button.dataset.gaAction = id;
  button.disabled = Boolean(blocked);
  const name = Object.assign(document.createElement('strong'), { textContent: label });
  const price = Object.assign(document.createElement('small'), { className: 'cost', textContent: cost });
  const note = Object.assign(document.createElement('small'), { className: 'hint', textContent: blocked || hint });
  button.append(name, price, note);
  return button;
}

function workChoices() {
  return Object.entries(actions).filter(([id, action]) => action.lane === lane && (
    id !== 'localClass' || state.localOffer || state.localCount > 0) && (
    !['tailor', 'deliver'].includes(id) || state.companyWeek > 0));
}

function renderWork() {
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.lane === lane));
  el('panel-kicker').textContent = laneLabels[lane];
  el('panel-title').textContent = laneTitles[lane];
  const field = fields[state.profile.field];
  el('panel-text').textContent = lane === 'pitch' ? `${field.local} · ${field.company}` : lane === 'publish' ? '글과 영상으로 강의를 알리고 원고를 모읍니다.' : `목표 · ${state.profile.outcome}`;
  list.replaceChildren(...workChoices().map(([id, action]) => {
    const charge = action.cash < 0 ? ` · ${-action.cash}만원` : action.cash > 0 ? ` · +${action.cash}만원` : '';
    const button = buttonFor(id, action.label, `${action.hours}시간${charge}`, action.hint, unavailable(state, id));
    if (id === 'practice' && state.history.length === 0 && state.week === 1) button.dataset.gaPrompt = id;
    return button;
  }));
}

function renderLive() {
  const field = fields[state.profile.field];
  const opening = state.liveTurn === 0;
  el('panel-kicker').textContent = opening ? '기업 현장 · 실습 시작' : '기업 현장 · 마무리';
  el('panel-title').textContent = opening ? '손이 멈춘 테이블' : '마지막 질문이 들어왔다';
  el('panel-text').textContent = opening ? field.live : field.closing;
  const hints = opening ? ['교안을 고쳐 예시를 준비했다면 바로 보여줄 수 있습니다.', '강의 시간은 지킬 수 있지만, 일부가 실습을 놓칠 수 있습니다.']
    : ['담당자와 실제 업무를 들어뒀다면 관련 사례를 꺼낼 수 있습니다.', '시간 안에 마치고 참고 자료를 건넵니다.'];
  list.replaceChildren(...liveActions[state.liveTurn].map((item, index) => buttonFor(item.id, item.label, '', hints[index])));
}

function renderEnd() {
  const taught = state.score !== null;
  const successful = status(state) === 'won';
  const note = state.score >= 81 ? '후일담 · 담당자가 다른 부서에도 소개해 보겠다고 했어요.'
    : successful ? '후일담 · 담당자가 다음 기수에 참고하겠다며 교안을 요청했어요.'
      : taught ? '후일담 · 실습과 질문 대응을 더 준비하면 좋겠다는 평가를 받았어요.'
        : '다음 판에서는 공개강의 후기나 영상, 지역 기관 강의 이력을 제안에 활용해 보세요.';
  el('panel-kicker').textContent = '강사 활동 결산';
  el('panel-title').textContent = taught ? '첫 기업강의를 마쳤다' : '첫 기업강의까지 한 걸음';
  el('panel-text').textContent = state.last;
  list.replaceChildren();
  const lines = [
    taught ? `담당자 평가 ${state.score}점` : '10주 차 마감',
    `공개강의 ${state.publicCount}회 · 지역 기관 ${state.localCount}회 · 후기 ${state.reviews}건`,
    `리허설 ${state.rehearsals}회 · 교안 수정 ${state.revisions}회 · 출간 ${state.books}권`,
    note,
  ];
  el('ending').replaceChildren(...lines.map((line, index) => Object.assign(document.createElement('p'), { textContent: line, className: index === 0 ? 'stamp' : '' })));
  if (taught) {
    const next = Object.assign(document.createElement('button'), { className: 'primary', type: 'button', textContent: '다음 장 · 다음 출강 만들기 →' });
    next.dataset.gaAction = 'continue';
    el('ending').append(next);
  }
}

function renderFollow() {
  el('panel-kicker').textContent = '후속 강의 노트';
  el('panel-title').textContent = '다음 출강을 만든다';
  el('panel-text').textContent = `앞으로 ${FOLLOW_WEEKS}주 동안 이전 담당자와 새 기업에 연락할 수 있습니다.`;
  list.replaceChildren();
  const accounts = [
    ['previous', '이전 기업 담당자', '첫 강의 결과와 참가자 피드백을 기다리고 있습니다.'],
    ['new', '새 기업 교육담당자', '교육이 필요한 대상과 이유를 조사할 수 있습니다.'],
  ];
  el('accounts').replaceChildren(...accounts.map(([id, title, introduction]) => {
    const client = state.follow[id];
    const container = document.createElement('article');
    container.className = 'account';
    container.dataset.state = client.stage;
    const heading = Object.assign(document.createElement('h3'), { textContent: title });
    const due = client.due && client.stage !== 'closed' ? ` · ${client.due}주 차까지` : '';
    const message = Object.assign(document.createElement('p'), { textContent: (client.message || introduction) + due });
    const options = document.createElement('div');
    options.className = 'actions';
    for (const [actionId, item] of Object.entries(followActions)) {
      if (item.client === id && item.stage === client.stage) options.append(buttonFor(actionId, item.label, `${item.hours}시간`, item.hint, followUnavailable(state, actionId)));
    }
    container.append(heading, message, options);
    return container;
  }));
}

function renderFollowEnd() {
  const previous = state.follow.previous.stage === 'booked';
  const next = state.follow.new.stage === 'booked';
  const fees = bookedFees(state.follow);
  el('panel-kicker').textContent = '후속 활동 결산';
  el('panel-title').textContent = fees ? '다음 출강이 정해졌다' : '다음 제안을 준비한다';
  el('panel-text').textContent = state.last;
  list.replaceChildren();
  const lines = [`확정 강의료 ${fees}만 원`, `재의뢰 ${Number(previous)}건 · 신규 섭외 ${Number(next)}건`, '확정 강의료는 다음 강의를 진행한 뒤 받을 금액입니다.'];
  el('ending').replaceChildren(...lines.map((line, index) => Object.assign(document.createElement('p'), { textContent: line, className: index === 0 ? 'stamp' : '' })));
  const nextChapter = Object.assign(document.createElement('button'), { className: 'primary', type: 'button', textContent: '본게임 시작 · 강사 활동 이어가기 →' });
  nextChapter.dataset.gaAction = 'career-start';
  el('ending').append(nextChapter);
}

function renderPanel() {
  const { phase } = state;
  form.hidden = phase !== 'setup';
  el('round').hidden = phase === 'setup';
  const ending = phase === 'result' || phase === 'follow-result' || phase === 'career-month';
  el('ending').hidden = !ending;
  el('accounts').hidden = phase !== 'follow' && !(phase === 'career' && lane === 'pitch');
  el('monthly-brief').hidden = phase !== 'career' || lane !== 'monthly';
  if (phase === 'setup') {
    el('panel-kicker').textContent = '강사 프로필';
    el('panel-title').textContent = '무엇을 가르칠까요?';
  } else if (phase === 'work') renderWork();
  else if (phase === 'live') renderLive();
  else if (phase === 'follow') renderFollow();
  else if (phase === 'follow-result') renderFollowEnd();
  else if (phase === 'career') {
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.lane === lane));
    renderCareerPanel(state, lane, buttonFor, abilities(state).teaching);
  }
  else if (phase === 'career-month') renderMonth(state);
  else if (phase === 'career-live') renderClassroom(state, buttonFor);
  else renderEnd();
  const feedback = el('feedback');
  feedback.hidden = phase === 'setup' || ending;
  feedback.textContent = [state.news, state.last].filter(Boolean).join(' ');
  if (phase === 'work' && state.week === 1 && state.history.length === 0) feedback.dataset.gaConfirmed = 'start';
  else delete feedback.dataset.gaConfirmed;
}

function render() {
  const { phase, profile } = state;
  const career = phase.startsWith('career');
  const businessClass = phase === 'career-live';
  const classroom = businessClass || phase === 'live' || (phase === 'result' && state.score !== null);
  const following = phase === 'follow' || phase === 'follow-result';
  const ending = phase === 'result' || phase === 'follow-result';
  const stage = following ? 3 : classroom ? 2 : state.localOffer || state.localCount || state.companyWeek ? 1 : 0;
  document.body.dataset.phase = phase;
  el('chapter').textContent = career ? '본게임 · 프리랜서 강사의 월간 일정' : phase === 'setup' ? '1장 · 첫 강의 기획' : chapterLabels[stage];
  el('subtitle').textContent = profile ? `${profile.topic} · ${profile.audience} 대상` : '내 분야로 첫 기업강의까지';
  el('location').textContent = businessClass ? state.career.leads.find((item) => item.id === state.career.session.lead).client : classroom ? fields[profile.field].company : profile ? `${profile.name}의 ${state.career && growthProgress(state.career).room ? '교육 준비실' : '작업실'}` : '작업실';
  el('room-time').textContent = businessClass ? '기업 강의 진행 중' : career ? phase === 'career-month' ? '월말 결산' : dateLabel(state.career.turn)
    : classroom ? '첫 기업강의 현장' : phase === 'setup' ? '첫 강의를 준비하는 저녁' : following ? '기업강의 이후 · 후속 일정' : `${Math.min(LIMIT, state.week)}주 차 · 주간 일정`;
  el('room').setAttribute('aria-label', classroom ? '프로젝터 앞에서 참가자들과 실습하는 기업강의 현장' : '비 오는 작업실, 강의안과 후기, 책을 준비하는 강사');
  el('room-goal').textContent = phase === 'setup' ? '내 분야에서 첫 강의 주제를 정한다'
    : classroom ? '오늘의 목표 · ' + profile.outcome : career ? '이번 주에 할 일을 고르고 문의와 출강을 관리한다' : following ? '이전 담당자와 새 기업에 후속 제안하기' : '10주 안에 첫 기업강의를 진행한다';
  el('room-note').textContent = phase === 'work' && state.companyWeek ? `${state.companyWeek}주 차 기업강의` : '';
  el('week').textContent = career ? `${phase === 'career-month' ? state.career.lastMonth.number : monthNumber(state.career.turn)}개월 차` : following ? `후속 ${Math.min(FOLLOW_WEEKS, state.follow.week)}주` : `${Math.min(LIMIT, state.week)}주 차`;
  el('hours').textContent = state.hours;
  el('cash').textContent = state.cash;
  el('reviews').textContent = state.reviews;
  el('abilities').hidden = phase === 'setup';
  for (const [key, value] of Object.entries(abilities(state))) {
    el(`skill-${key}`).value = value;
    el(`value-${key}`).textContent = value;
  }
  el('lanes').hidden = phase !== 'work' && phase !== 'career';
  el('studio-tab').hidden = phase !== 'career';
  el('monthly-tab').hidden = phase !== 'career';
  el('lifestyle-tab').hidden = phase !== 'career';
  el('growth-tab').hidden = phase !== 'career';
  el('game-footer').hidden = phase === 'setup';
  el('follow-trail').hidden = !following && !career;
  for (const [index, node] of chapterTabs.entries()) {
    node.classList.toggle('active', index === (career ? 3 : stage));
    if (index === (career ? 3 : stage)) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  }
  const advance = el('advance');
  advance.hidden = phase === 'live' || businessClass;
  advance.textContent = phase === 'career-month' ? '다음 달 시작 →' : ending ? '다시 시작 ↺' : '이번 주 마감 →';
  advance.dataset.gaAction = phase === 'career-month' ? 'next-month' : career ? 'career-advance' : ending ? 'restart' : following ? 'follow-advance' : 'advance';
  advance.toggleAttribute('data-ga-restart', ending);
  el('fees').hidden = phase !== 'work' && phase !== 'follow' && phase !== 'career';
  el('fees').textContent = career ? `주간 생활비 ${CAREER_EXPENSE}만 원 · 네 주마다 결산합니다`
    : phase === 'follow' ? `후속 활동 ${FOLLOW_WEEKS}주 · 주간 생활비 ${WEEK_EXPENSE}만 원 · 게임 속 금액은 가상입니다`
    : `주간 생활비 ${WEEK_EXPENSE}만 원 · ${LIMIT}주 안에 첫 기업강의 · 게임 속 금액은 가상입니다`;
  el('portfolio').hidden = phase === 'setup';
  el('contacts').hidden = !career;
  const assets = [`후기 ${state.reviews}건`, `유튜브 시강 ${state.videos}개`, `블로그 글 ${state.articles}편`, `책 원고 ${state.sections}꼭지`, `출간 ${state.books}권`, `기관 출강 ${state.localCount}회`, `신청 후보 ${state.readers}명`];
  el('assets').replaceChildren(...assets.map((entry) => Object.assign(document.createElement('li'), { textContent: entry })));
  renderPanel();
  renderCareerOverview(state);
  renderResume();
  drawRoom(profile?.character ?? radio(), state);
}

function dispatch(id, quality) {
  const phase = state.phase;
  if (id === 'start' && phase === 'setup') start(state, defaultProfile);
  else if (!step(state, id, quality)) return false;
  if (id === 'career-start' || id === 'next-month') lane = 'monthly';
  if (id === 'career-advance' && state.news && state.phase === 'career') lane = 'pitch';
  if (phase === 'career-live' && state.phase === 'career') lane = 'pitch';
  if (id === 'advance' && (state.localOffer || state.companyWeek)) lane = 'pitch';
  render();
  if (phase !== state.phase) window.scrollTo(0, 0);
  return true;
}

function reset(nextSeed = baseline) {
  if (el('composer').open) el('composer').close();
  if (el('negotiation').open) el('negotiation').close();
  if (el('lesson-plan').open) el('lesson-plan').close();
  if (el('coach-dialog').open) el('coach-dialog').close();
  state = newGame(nextSeed);
  lane = 'teach';
  saveEpoch++;
  saveEnabled = false;
  el('save-status').hidden = true;
  render();
}

function saveMessage(text) {
  const output = el('save-status');
  output.hidden = false;
  output.textContent = text;
}

function enableSave(slot) {
  saveEpoch++;
  saveStamp = slot.stamp;
  saveEnabled = slot.kind !== 'unavailable';
}

function queueSave() {
  if (!saveEnabled) return;
  const epoch = saveEpoch;
  const snap = structuredClone(state);
  saveTail = saveTail.then(async () => {
    if (epoch !== saveEpoch || !saveEnabled) return;
    const result = await writeSave(snap, saveStamp);
    if (epoch !== saveEpoch) return;
    if (result.kind === 'saved') {
      saveStamp = result.stamp;
      saveMessage('이 브라우저에 저장했어요.');
    } else if (result.kind === 'conflict') {
      saveEnabled = false;
      saveMessage('다른 탭의 저장이 더 최신입니다. 이 탭에서는 저장을 멈췄어요.');
    } else saveMessage('이번 진행을 저장하지 못했어요. 현재 화면에서는 계속 플레이할 수 있습니다.');
  });
}

function renderResume() {
  const area = el('resume-area');
  if (state.phase !== 'setup') { area.hidden = true; return; }
  const slot = readSave();
  area.hidden = slot.kind === 'empty';
  el('resume').hidden = slot.kind !== 'ready';
  if (slot.kind === 'ready') {
    const saved = slot.record.state;
    const where = saved.phase === 'career-month' ? `${saved.career.lastMonth.number}개월 차 월말 결산` : saved.career ? dateLabel(saved.career.turn) : '튜토리얼';
    el('resume-detail').textContent = `${saved.profile.name} · ${where}`;
  } else el('resume-detail').textContent = slot.kind === 'empty' ? '' : slot.kind === 'unavailable' ? '브라우저 저장소를 사용할 수 없어요.' : '이 저장 기록은 현재 버전에서 열 수 없어요.';
}

el('resume').addEventListener('click', () => {
  const slot = readSave();
  if (slot.kind !== 'ready') { renderResume(); return; }
  enableSave(slot);
  state = slot.record.state;
  lane = state.phase === 'career' ? 'monthly' : 'teach';
  render();
  saveMessage('저장한 시점에서 이어서 시작했어요.');
  window.scrollTo(0, 0);
});
el('save').addEventListener('click', () => {
  if (saveEnabled) queueSave();
  else if (el('save-status').hidden) saveMessage('이 탭에서는 저장할 수 없어요. 이어하기로 저장 기록을 다시 열어주세요.');
});
window.addEventListener('storage', (event) => { if (event.key === SAVE_KEY && state.phase === 'setup') renderResume(); });

function refreshDraft() {
  const { kind, draft, selections } = composing;
  const { lines, complete } = assembleDraft(draft, selections);
  el('draft-send').disabled = !complete;
  if (!lines.some(Boolean)) { el('draft-preview').textContent = ''; return; }
  const [first, second, third] = lines;
  el('draft-preview').textContent = kind === 'ask'
    ? [`제목  ${first || '—'}`, '안녕하세요. 교육 문의 감사합니다.', second, third, `${state.profile.name} 드림`].filter(Boolean).join('\n')
    : [`${state.profile.topic} 교육 제안`, ...lines.map((line, index) => line && `${draft.slots[index].label}  ${line}`)].filter(Boolean).join('\n');
}

function openComposer(id) {
  if (followUnavailable(state, id)) return;
  const kind = id === 'new-pitch' ? 'new-pitch' : 'ask';
  const draft = draftFor(kind, state.profile);
  composing = { id, kind, draft, selections: draft.slots.map(() => null) };
  el('draft-kicker').textContent = kind === 'ask' ? '메일 작성 · 3시간' : '제안서 구성 · 3시간';
  el('draft-title').textContent = draft.title;
  el('draft-brief').textContent = draft.brief;
  el('draft-options').replaceChildren(...draft.slots.map((group, index) => {
    const set = document.createElement('fieldset');
    set.className = 'draft-slot';
    set.append(Object.assign(document.createElement('legend'), { textContent: group.label }));
    group.choices.forEach((choice, choiceIndex) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: `part-${index}`, value: choiceIndex });
      input.addEventListener('change', () => {
        composing.selections[index] = choiceIndex;
        refreshDraft();
      });
      label.append(input, document.createTextNode(choice.text));
      set.append(label);
    });
    return set;
  }));
  refreshDraft();
  el('composer').showModal();
}

el('draft-cancel').addEventListener('click', () => el('composer').close());
el('composer').addEventListener('close', () => { composing = null; });
el('compose-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!composing) return;
  const { id, draft, selections } = composing;
  const { complete, quality, missing } = assembleDraft(draft, selections);
  if (!complete) return;
  el('composer').close();
  if (dispatch(id, quality)) {
    if (missing.length > 0) {
      state.last += ` 다음 문안에서는 ${missing.join('·')}에 상대가 요청한 조건을 더 구체적으로 넣어 보세요.`;
      renderPanel();
    }
    queueSave();
  }
});

function openNegotiation(id) {
  const item = state.career?.leads.find((entry) => entry.id === id.split(':')[1]);
  if (!item || !legalActions(state).some((action) => action.id === id)) return;
  negotiating = id;
  el('negotiation-context').textContent = `${item.client} · ${item.target} · 기존 과정 ${item.fee}만 원.${item.asked ? ` 확인한 예산은 ${item.budget ?? item.fee}만 원입니다.` : ' 아직 예산을 물어보지 않았습니다.'}`;
  el('desired-fee').value = item.fee;
  el('negotiation').showModal();
  el('desired-fee').select();
}

el('negotiate-cancel').addEventListener('click', () => el('negotiation').close());
el('negotiation').addEventListener('close', () => { negotiating = null; });
el('negotiate-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!negotiating) return;
  if (dispatch(negotiating, el('desired-fee').valueAsNumber)) {
    el('negotiation').close();
    queueSave();
  }
});

function lessonValue() {
  const rows = [...el('lesson-blocks').children];
  const ordered = rows.map((row) => row.querySelector('select').value);
  return {
    order: ordered,
    minutes: Object.fromEntries(rows.map((row, index) => [ordered[index], row.querySelector('input').valueAsNumber])),
    method: el('lesson-method').value, task: el('lesson-task').value.trim(), output: el('lesson-output').value.trim(),
  };
}

function checkLessonForm() {
  if (!planning) return;
  const draft = lessonValue();
  const used = plannedMinutes(draft);
  const valid = validLessonPlan(draft, planning.total);
  el('lesson-plan-save').disabled = !valid;
  el('lesson-timing').textContent = new Set(draft.order).size < 4 ? '네 순서에 서로 다른 활동을 선택해 주세요.'
    : !Number.isSafeInteger(used) || draft.order.some((key) => draft.minutes[key] < 5) ? '각 활동에 5분 이상을 배정해 주세요.'
      : used > planning.total ? `강의 시간보다 ${used - planning.total}분 많습니다. 시간을 조금 줄여주세요.`
        : `배정 ${used}분 / ${planning.total}분 · 돌발상황에 쓸 여유 ${planning.total - used}분`;
}

function openLessonForm(id) {
  const item = state.career?.leads.find((entry) => entry.id === id.split(':')[1]);
  if (!item || !legalActions(state).some((action) => action.id === id)) return;
  const draft = item.plan ?? suggestedLesson(item);
  const request = lessonRequest(item);
  planning = { id, total: request.total };
  el('lesson-request').textContent = `${item.client} · ${item.target} · ${request.total}분. ${item.monthly?.concern ?? request.goal}`;
  el('lesson-blocks').replaceChildren(...draft.order.map((key, index) => {
    const row = Object.assign(document.createElement('div'), { className: 'lesson-row' });
    const orderLabel = Object.assign(document.createElement('label'), { textContent: `${index + 1}번째 활동` });
    const select = document.createElement('select');
    select.replaceChildren(...Object.entries(blocks).map(([value, block]) => new Option(block.label, value)));
    select.value = key;
    orderLabel.append(select);
    const timeLabel = Object.assign(document.createElement('label'), { textContent: '분' });
    const input = Object.assign(document.createElement('input'), { type: 'number', min: '5', max: String(request.total), step: '1', required: true, value: String(draft.minutes[key]) });
    input.setAttribute('aria-label', `${index + 1}번째 활동 시간(분)`);
    timeLabel.append(input);
    row.append(orderLabel, timeLabel);
    return row;
  }));
  el('lesson-method').replaceChildren(...Object.entries(methods).map(([value, label]) => new Option(label, value)));
  el('lesson-method').value = draft.method;
  el('lesson-task').value = draft.task;
  el('lesson-output').value = draft.output;
  el('lesson-plan-save').textContent = item.plan ? '수정한 강의안 저장' : '강의안 준비 · 3시간';
  checkLessonForm();
  el('lesson-plan').showModal();
}

el('lesson-plan-form').addEventListener('input', checkLessonForm);
el('lesson-plan-form').addEventListener('change', checkLessonForm);
el('lesson-plan-close').addEventListener('click', () => el('lesson-plan').close());
el('lesson-plan').addEventListener('close', () => { planning = null; });
el('lesson-plan-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!planning) return;
  const draft = lessonValue();
  if (validLessonPlan(draft, planning.total) && dispatch(planning.id, draft)) {
    el('lesson-plan').close();
    queueSave();
  }
});

function openCoach(context) {
  if (context === 'classroom' && state.phase === 'career-live') {
    const current = incidentFor(state.career.session);
    coaching = { context, kind: 'classroom', situation: current.situation, goal: current.goal, minutes: state.career.session.remaining };
  } else if (context.startsWith('lead:') && state.phase === 'career') {
    const item = state.career.leads.find((entry) => entry.id === context.split(':')[1]);
    if (!item || !['inquiry', 'qualified'].includes(item.stage)) return;
    coaching = {
      context, kind: 'inquiry', situation: `${item.target} 문의입니다. ${item.monthly?.concern ?? '강의 대상, 결과물, 시간과 예산을 조율해야 합니다.'}${item.asked ? ` 확인한 예산은 ${item.budget ?? item.fee}만 원입니다.` : ''}`,
      goal: '교육 조건과 가능한 범위를 확인하고 다음에 누가 무엇을 할지 합의한다.', minutes: item.minutes ?? 90,
    };
  } else return;
  el('coach-context').textContent = coaching.situation;
  el('coach-prompt').textContent = coaching.kind === 'classroom' ? '지금 참가자에게 실제로 어떻게 말하시겠어요?' : '담당자에게 어떤 말이나 메일로 답하시겠어요?';
  el('coach-answer').value = '';
  el('coach-status').textContent = '게임 속 상대에게 답하면 대화가 이어집니다. 코치 의견은 연습용으로 볼 수 있어요.';
  el('coach-result').hidden = true;
  renderDialogueLog(coaching);
  el('coach-dialog').showModal();
  el('coach-answer').focus();
}

function transcript(active) {
  if (active.kind === 'classroom') return state.career.session?.dialogue ?? [];
  return state.career.leads.find((entry) => entry.id === active.context.split(':')[1])?.dialogue ?? [];
}

function renderDialogueLog(active) {
  const rows = transcript(active);
  const speaker = active.kind === 'classroom' ? '수강생' : '담당자';
  const log = el('dialogue-log');
  log.hidden = !rows.length;
  log.replaceChildren(...rows.flatMap((row) => [
    Object.assign(document.createElement('p'), { textContent: `나 · ${row.answer}` }),
    Object.assign(document.createElement('p'), { textContent: `${speaker} · ${row.reaction}` }),
  ]));
  const cost = active.kind === 'classroom' ? (rows.length ? 3 : 4) : 1;
  const time = active.kind === 'classroom' ? state.career.session?.remaining ?? 0 : state.hours;
  el('coach-submit').disabled = rows.length >= 2 || time < cost;
  el('coach-submit').textContent = rows.length >= 2 ? '대화 완료' : `상대에게 답하기 · ${cost}${active.kind === 'classroom' ? '분' : '시간'}`;
  el('coach-only').disabled = false;
}

el('coach-close').addEventListener('click', () => el('coach-dialog').close());
el('coach-dialog').addEventListener('close', () => { coaching = null; });

function sendPractice(dialogue) {
  const active = coaching;
  const answer = el('coach-answer').value.trim();
  if (!active || !answer || (dialogue && el('coach-submit').disabled)) {
    if (active && !answer) el('coach-answer').reportValidity();
    return;
  }
  el('coach-result').hidden = true;
  if (dialogue) {
    const reaction = responseFor(active, answer, transcript(active));
    if (!useDialogue(state, active.context, answer, reaction)) return;
    queueSave();
    render();
    el('coach-answer').value = '';
    el('coach-status').textContent = active.kind === 'classroom' ? '대화를 이어가거나 돌아가 이 답변대로 수업을 진행하세요.' : '응대를 이어가거나 돌아가 견적을 검토하세요.';
    renderDialogueLog(active);
    return;
  }
  const feedback = practiceTips(active, answer);
  const details = ['strength', 'gap', 'sample'].flatMap((key, index) => [
    Object.assign(document.createElement('dt'), { textContent: ['잘한 점', '보완할 점', '말하기 예'][index] }),
    Object.assign(document.createElement('dd'), { textContent: feedback[key] }),
  ]);
  el('coach-result').replaceChildren(...details);
  el('coach-result').hidden = false;
  el('coach-status').textContent = '연습 피드백';
}

el('coach-form').addEventListener('submit', (event) => {
  event.preventDefault();
  sendPractice(true);
});
el('coach-only').addEventListener('click', () => sendPractice(false));

el('round').addEventListener('click', (event) => {
  const coach = event.target.closest('[data-coach]');
  if (coach) { openCoach(coach.dataset.coach); return; }
  const button = event.target.closest('[data-ga-action]');
  if (!button || button.disabled) return;
  const id = button.dataset.gaAction;
  if (id === 'new-pitch' || id === 'ask') {
    openComposer(id);
    return;
  }
  if (id.startsWith('negotiate:')) { openNegotiation(id); return; }
  if (id.startsWith('prepare:')) { openLessonForm(id); return; }
  if (dispatch(id)) queueSave();
  const focus = state.phase === 'work' ? list.querySelector(`[data-ga-action="${id}"]:not(:disabled), button:not(:disabled)`) : el('round').querySelector('button:not(:disabled)');
  const target = focus ?? el('advance');
  if (!target.hidden) target.focus({ preventScroll: true });
});
el('advance').addEventListener('click', () => {
  if (state.phase === 'result' || state.phase === 'follow-result') { reset(); window.scrollTo(0, 0); return; }
  const id = el('advance').dataset.gaAction;
  if (dispatch(id)) queueSave();
  window.scrollTo(0, 0);
});

window.__GA__ = {
  version: 1,
  reset,
  state: () => structuredClone(state),
  status: () => status(state),
  legalActions: () => legalActions(state),
  step: (action) => typeof action === 'string' ? dispatch(action) : dispatch(action.id, action.plan ?? action.price ?? action.quality),
  progress: () => state.phase.endsWith('result') ? 1 : state.phase === 'follow' ? .8 + state.follow.week * .04 : state.phase === 'live' ? .9 + state.liveTurn * .04 : Math.min(.85, state.week / LIMIT * .5 + (state.localCount ? .15 : 0) + (state.companyWeek ? .2 : 0)),
  snapshot: () => structuredClone(state),
  restore: (snapshot) => { state = structuredClone(snapshot); lane = 'teach'; render(); },
  actionTags: () => [],
  phase: () => state.phase,
};
render();
