const catalog = {
  plant: { kind: 'room', label: '초록 화분과 작은 액자', price: 38 },
  books: { kind: 'room', label: '목제 책장과 독서등', price: 92 },
  navy: { kind: 'outfit', label: '네이비 재킷', price: 44 },
  knit: { kind: 'outfit', label: '아이보리 니트', price: 32 },
  car: { kind: 'vehicle', label: '중고 소형차', price: 480 },
};

const standard = () => ({ owned: [], room: 'original', outfit: 'original' });
export const lifestyle = (career) => career.life ?? standard();

export function validLifestyle(life) {
  if (!life || !Array.isArray(life.owned) || new Set(life.owned).size !== life.owned.length || !life.owned.every((id) => Object.hasOwn(catalog, id))) return false;
  return ['room', 'outfit'].every((kind) => life[kind] === 'original' || (life.owned.includes(life[kind]) && catalog[life[kind]].kind === kind));
}

export function lifestyleChoices(state) {
  const life = lifestyle(state.career);
  const choices = [];
  for (const [key, item] of Object.entries(catalog)) {
    if (!life.owned.includes(key)) {
      choices.push({ id: `life-buy:${key}`, label: `${item.label} 구매`, key, price: item.price,
        hint: item.kind === 'vehicle' ? '장거리 출강 때 이동 2시간과 교통비 6만 원을 아낍니다.' : '작업실이나 캐릭터에 바로 적용합니다.',
        blocked: state.cash < item.price ? `${item.price - state.cash}만 원이 더 필요해요.` : '' });
    } else if (item.kind === 'vehicle' || life[item.kind] === key) {
      choices.push({ label: `${item.label} · ${item.kind === 'vehicle' ? '보유' : '사용 중'}`, hint: item.kind === 'vehicle' ? '장거리 출강에 자동으로 사용합니다.' : '', blocked: '' });
    } else choices.push({ id: `life-use:${key}`, label: `${item.label} 적용`, key, price: 0, hint: '이미 구입한 물건입니다.', blocked: '' });
  }
  for (const kind of ['room', 'outfit']) {
    if (life[kind] !== 'original') choices.push({ id: `life-reset:${kind}`, label: kind === 'room' ? '원래 작업실로 바꾸기' : '원래 옷으로 바꾸기', key: kind, price: 0, hint: '', blocked: '' });
  }
  return choices;
}

export function lifestyleStep(state, id) {
  const choice = lifestyleChoices(state).find((entry) => entry.id === id);
  if (!choice || choice.blocked) return false;
  const career = state.career;
  const life = career.life ??= standard();
  if (id.startsWith('life-reset:')) {
    life[choice.key] = 'original';
    state.last = '기존 모습으로 바꿨습니다.';
    return true;
  }

  const item = catalog[choice.key];
  if (choice.price) {
    life.owned.push(choice.key);
    state.cash -= choice.price;
    career.current.expenses += choice.price;
    career.current.lifestyle = (career.current.lifestyle ?? 0) + choice.price;
  }
  if (item.kind !== 'vehicle') life[item.kind] = choice.key;
  state.last = choice.price ? `${item.label} 구매 · ${choice.price}만 원을 썼습니다.` : `‘${item.label}’을 적용했습니다.`;
  return true;
}

export function travelFor(career, item) {
  if (!item.far) return { hours: 0, cost: 0, label: '' };
  return lifestyle(career).owned.includes('car') ? { hours: 0, cost: 6, label: '자가용 이동비 6만 원' }
    : { hours: 2, cost: 12, label: '장거리 이동 2시간 · 교통비 12만 원' };
}
