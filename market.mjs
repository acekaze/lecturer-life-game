const periods = [
  { title: '지역 교육 모집', note: '공개강의 소식과 짧은 안내 글이 잘 닿습니다.', youtube: -1, social: 2, localClose: 3 },
  { title: '기업 실습 과정 편성', note: '교육팀이 실제 과정을 보여주는 영상과 실습 결과를 찾습니다.', youtube: 2, social: 0, localClose: 2 },
  { title: '다음 기수 준비', note: '기존 담당자가 다음 기수 계획을 검토합니다. 새 사례가 있어야 온라인 문의도 잘 들어옵니다.', youtube: 0, social: 0, localClose: 4 },
  { title: '짧은 특강·예산 점검', note: '짧은 주제 소개를 먼저 확인하는 담당자가 많습니다.', youtube: 0, social: 1, localClose: 2 },
];

export const marketOf = (turn) => periods[Math.floor((turn - 1) / 4) % periods.length];
export const materialKey = (source) => source === 'youtube' ? 'video' : 'text';
export const materialCount = (career, key) => career.materials?.[key] ?? 0;

export function addMaterial(career, key, count = 1) {
  career.materials ??= { video: 0, text: 0, feedback: 0 };
  career.materials[key] = Math.min(4, career.materials[key] + count);
}

export function useMaterial(career, key) {
  if (!materialCount(career, key)) return false;
  career.materials[key]--;
  return true;
}

export function availableClient(career, name) {
  const stages = ['contacted', 'inquiry', 'qualified', 'sent', 'booked'];
  const contact = career.contacts.find((item) => item.name === name);
  return career.turn >= (contact?.nextWindow ?? 0)
    && !career.leads.some((item) => item.client === name && stages.includes(item.stage));
}

export function courseInterval(type) {
  if (type === 'enterprise') return 8;
  if (type === 'forum') return 6;
  if (type === 'local') return 5;
  return 4;
}
