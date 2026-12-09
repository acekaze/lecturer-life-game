export const ROOM_RENT = 38;
export const ASSISTANT_FEE = 35;
const formats = {
  clinic: { title: '소규모 실습반', minimum: 4, seats: 6, tuition: 19, cost: 28, minutes: 90 },
  cohort: { title: '공개 워크숍', minimum: 7, seats: 12, tuition: 24, cost: 65, minutes: 180 },
};

const empty = () => ({ room: false, assistant: false, enterpriseCount: 0, ownCount: 0, nextEnterprise: 0, program: null });
export const growthProgress = (career) => career.growth ?? empty();

export function validGrowth(progress) {
  if (!progress || typeof progress.room !== 'boolean' || typeof progress.assistant !== 'boolean') return false;
  if (!['enterpriseCount', 'ownCount', 'nextEnterprise'].every((key) => Number.isSafeInteger(progress[key]) && progress[key] >= 0)) return false;
  const p = progress.program;
  if (p === null) return true;
  if (!p || typeof p.title !== 'string' || !p.title.trim() || p.title.length > 100 || !['ready', 'enrolling', 'booked'].includes(p.stage)) return false;
  if (p.stage === 'ready') return true;
  const format = formats[p.format];
  return Boolean(format && Number.isSafeInteger(p.enrolled) && p.enrolled >= 1 && p.enrolled <= format.seats
    && Number.isSafeInteger(p.until) && p.until >= 1 && Number.isSafeInteger(p.lastPromotion) && p.lastPromotion >= 0
    && (p.stage !== 'booked' || (typeof p.jobId === 'string' && /^\d+$/.test(p.jobId))));
}

const active = (item) => ['contacted', 'inquiry', 'qualified', 'sent', 'booked'].includes(item.stage);

function priceLine(state, item) {
  return item.blocked || (state.hours < item.hours ? `${item.hours - state.hours}시간이 더 필요해요.` : '')
    || (state.cash < item.price ? `${item.price - state.cash}만 원이 더 필요해요.` : '');
}

export function growthChoices(state, reputation) {
  if (state.phase !== 'career') return [];
  const career = state.career;
  const progress = growthProgress(career);
  const program = progress.program;
  const enterpriseOpen = career.leads.some((item) => item.type === 'enterprise' && active(item));
  const options = [];
  if (!progress.room) options.push({ id: 'growth-room', track: 'enterprise', label: '준비실 임대 시작', hours: 3, price: 320,
    hint: `대형 과정의 리허설과 자료 조율을 할 별도 공간입니다. 월 임대료 ${ROOM_RENT}만 원.`, blocked: reputation < 45 ? '명성 45점부터 임대할 수 있어요.' : '' });
  else options.push({ id: 'growth-release', track: 'enterprise', label: '준비실 임대 종료', hours: 0, price: 0,
    hint: '다음 결산부터 임대료를 내지 않습니다. 다시 쓰려면 임대해야 합니다.', blocked: enterpriseOpen ? '먼저 진행 중인 대형 교육을 마쳐야 해요.' : '' });
  if (!progress.assistant) options.push({ id: 'growth-assistant', track: 'enterprise', label: '보조강사 섭외 및 교육', hours: 4, price: 60,
    hint: `분반 실습과 질문 대응을 맡습니다. 대형 출강마다 진행비 ${ASSISTANT_FEE}만 원.`, blocked: reputation < 60 ? '명성 60점부터 섭외할 수 있어요.' : '' });
  options.push({ id: 'growth-enterprise', track: 'enterprise', label: '60명 기업 워크숍 제안', hours: 4, price: 0,
    hint: '3시간 분반 실습입니다. 보조강사와 역할을 나누고 준비부터 출강까지 팀으로 운영합니다.',
    blocked: reputation < 90 ? '명성 90점이 필요해요.' : !progress.room || !progress.assistant ? '준비실과 보조강사가 둘 다 필요해요.'
      : enterpriseOpen ? '이미 대형 교육 일정을 협의하고 있어요.' : career.turn < progress.nextEnterprise ? '기업이 다음 기수를 준비하고 있어요.' : '' });
  if (!program) options.push({ id: 'growth-design', track: 'own', label: '내 이름의 과정 기획', hours: 5, price: 90,
    hint: '전문 분야를 공개 과정으로 만들고 모집 자료를 준비합니다.',
    blocked: reputation < 65 ? '명성 65점이 필요해요.' : state.reviews < 8 && !state.books ? '후기 8건 또는 출간 이력이 필요해요.' : '' });
  if (program?.stage === 'ready') {
    for (const [id, format] of Object.entries(formats)) options.push({ id: `growth-open:${id}`, track: 'own', label: `${format.title} 모집 시작`, hours: 3, price: format.cost,
      hint: `최소 ${format.minimum}명 · 정원 ${format.seats}명 · 1인 ${format.tuition}만 원. 두 주 안에 최소 인원을 모읍니다.` });
  }
  if (program?.stage === 'enrolling') {
    const format = formats[program.format];
    options.push({ id: 'growth-promote', track: 'own', label: '새 사례로 공개 과정 홍보', hours: 3, price: 0,
      hint: `현재 ${program.enrolled}명 / 최소 ${format.minimum}명. 새 글이나 영상 사례 한 개로 신청을 받습니다.`,
      blocked: program.enrolled >= format.seats ? '정원을 모두 채웠어요.' : program.lastPromotion === career.turn ? '이번 주에는 이미 모집 소식을 알렸어요.'
        : !(career.materials?.text || career.materials?.video) ? '홍보에 쓸 새 글 또는 영상 사례가 필요해요.' : '' });
  }
  return options.map((item) => ({ ...item, blocked: priceLine(state, item) }));
}

export function growthStep(state, id, reputation, lead) {
  const action = growthChoices(state, reputation).find((item) => item.id === id);
  if (!action || action.blocked) return false;
  const { career } = state;
  const growth = career.growth ??= empty();
  state.hours -= action.hours;
  state.cash -= action.price;
  career.current.expenses += action.price;
  career.current.growthCosts = (career.current.growthCosts ?? 0) + action.price;
  if (id === 'growth-room') {
    growth.room = true;
    state.last = '준비실을 얻었습니다. 팀 교육을 리허설할 공간을 확보했어요.';
  } else if (id === 'growth-release') {
    growth.room = false;
    state.last = '준비실 임대를 종료했습니다.';
  } else if (id === 'growth-assistant') {
    growth.assistant = true;
    state.last = '보조강사와 실습 확인, 질문 분담과 자료 관리를 연습했습니다.';
  } else if (id === 'growth-enterprise') {
    lead(career, 'enterprise', '대기업 인재개발팀', 'contacted', 310, '60명 분반 실무 워크숍', career.turn + 1, { minutes: 180, type: 'enterprise' });
    career.current.outreach++;
    state.last = '분반 운영과 보조강사 역할을 포함한 대형 워크숍을 제안했습니다.';
  } else if (id === 'growth-design') {
    growth.program = { title: `${state.profile.name}의 ${state.profile.topic} 과정`, stage: 'ready' };
    state.last = `‘${growth.program.title}’을 준비했습니다. 규모를 정해 모집할 수 있어요.`;
  } else if (id.startsWith('growth-open:')) {
    const format = id.slice('growth-open:'.length);
    const reach = career.channels.youtube.audience + career.channels.social.audience;
    const initial = 1 + Math.min(2, Math.floor(reach / 65));
    Object.assign(growth.program, { stage: 'enrolling', format, enrolled: initial, until: career.turn + 1, lastPromotion: 0 });
    state.last = `${formats[format].title} 모집을 열었습니다. 초기 신청 ${initial}명. 두 주 뒤 개설 여부를 정합니다.`;
  } else {
    const program = growth.program;
    const format = formats[program.format];
    const key = career.materials.text ? 'text' : 'video';
    career.materials[key]--;
    program.lastPromotion = career.turn;
    const count = Math.min(format.seats - program.enrolled, state.reviews >= 18 ? 4 : 3);
    program.enrolled += count;
    state.last = `새 사례로 과정을 알렸습니다. 신청 +${count}명 · 현재 ${program.enrolled}명.`;
  }
  return true;
}

export function growthClose(state, completedTurn, updates, lead) {
  const career = state.career;
  const growth = career.growth;
  if (!growth) return;
  if (completedTurn % 4 === 0 && growth.room) {
    state.cash -= ROOM_RENT;
    career.current.expenses += ROOM_RENT;
    career.current.growthCosts = (career.current.growthCosts ?? 0) + ROOM_RENT;
    updates.push(`준비실 임대료 ${ROOM_RENT}만 원을 냈습니다.`);
  }
  const program = growth.program;
  if (program?.stage === 'booked') {
    const job = career.leads.find((item) => item.id === program.jobId);
    if (!job || job.stage === 'expired') growth.program = { title: program.title, stage: 'ready' };
  }
  if (program?.stage !== 'enrolling' || completedTurn < program.until) return;
  const format = formats[program.format];
  if (program.enrolled < format.minimum) {
    growth.program = { title: program.title, stage: 'ready' };
    updates.push(`자체 과정은 ${program.enrolled}명 신청으로 최소 ${format.minimum}명 기준을 채우지 못했습니다.`);
    return;
  }
  const dates = new Set(career.leads.filter((item) => item.stage === 'booked').map((item) => item.due));
  let turn = career.turn;
  while (dates.has(turn)) turn++;
  const job = lead(career, 'own', '자체 과정 수강생', 'booked', program.enrolled * format.tuition, program.title, turn, { minutes: format.minutes, type: 'own' });
  job.participants = program.enrolled;
  program.stage = 'booked';
  program.jobId = job.id;
  career.current.booked++;
  updates.push(`자체 과정 ${program.enrolled}명으로 개설 확정 · 예정 수입 ${job.fee}만 원.`);
}

export function finishGrowthJob(career, item) {
  const growth = career.growth;
  if (item.type === 'enterprise') {
    growth.enterpriseCount++;
    growth.nextEnterprise = career.turn + 8;
  } else if (item.type === 'own') {
    growth.ownCount++;
    growth.program = { title: growth.program.title, stage: 'ready' };
  }
}
