import { validMonthly } from './monthly.mjs';
import { validDialogue, validIncidentPack } from './interactions.mjs';
import { blocks, lessonRequest, validLessonPlan, validLessonSession } from './lesson.mjs';
import { validLifestyle } from './lifestyle.mjs';
import { validGrowth } from './growth.mjs';

export const SAVE_KEY = 'lecturer-life:career';
const VERSION = 1;
const game = 'lecturer-life';
const phases = new Set(['work', 'live', 'result', 'follow', 'follow-result', 'career', 'career-live', 'career-month']);
const leadStages = new Set(['contacted', 'inquiry', 'qualified', 'sent', 'booked', 'delivered', 'checkin', 'complete', 'expired', 'declined']);
const regularSources = ['youtube', 'social', 'outreach', 'repeat'];
const leadSources = new Set([...regularSources, 'enterprise', 'own']);
const leadTypes = ['company', 'local', 'forum', 'enterprise', 'own'];
const followStages = new Set(['report', 'brief', 'find', 'target', 'waiting', 'inquiry', 'scope', 'booked', 'closed']);
const count = (value) => Number.isSafeInteger(value) && value >= 0;
const text = (value, max = 5000) => typeof value === 'string' && value.length <= max;

function validLedger(item) {
  return item && ['youtube', 'social'].every((source) => item[source] && ['audience', 'exposure', 'inquiries'].every((key) => count(item[source][key])))
    && ['outreach', 'repeat', 'booked', 'delivered', 'income', 'expenses'].every((key) => count(item[key]))
    && ['reputationGained', 'highestFee', 'investments', 'declined', 'lifestyle', 'growthCosts'].every((key) => item[key] === undefined || count(item[key]))
    && item.bySource && regularSources.every((source) => count(item.bySource[source]))
    && ['enterprise', 'own'].every((source) => item.bySource[source] === undefined || count(item.bySource[source]));
}

function validCareer(item, phase) {
  if (!item || !count(item.turn) || item.turn < 1 || !count(item.nextId) || !count(item.totalDelivered) || !validLedger(item.current)) return false;
  if (item.reputation !== undefined && !count(item.reputation)) return false;
  if (item.life !== undefined && !validLifestyle(item.life)) return false;
  if (item.growth !== undefined && !validGrowth(item.growth)) return false;
  if (item.materials !== undefined && (!item.materials || !['video', 'text', 'feedback'].every((key) => count(item.materials[key]) && item.materials[key] <= 4))) return false;
  if (item.lastRegionalMonth !== undefined && !count(item.lastRegionalMonth)) return false;
  if (item.brief !== undefined && !validMonthly(item.brief)) return false;
  if (item.incidentDraw !== undefined || item.incidentHistory !== undefined) {
    for (const slot of ['opening', 'closing', 'short']) {
      const history = item.incidentHistory?.[slot];
      if (!count(item.incidentDraw?.[slot]) || !Array.isArray(history) || history.length > 8 || !history.every((title) => text(title, 55))) return false;
    }
  }
  if (item.studio !== undefined) {
    const studio = item.studio;
    if (!studio || !['gear', 'training', 'certificate'].every((key) => typeof studio[key] === 'boolean') || !studio.courses || typeof studio.courses !== 'object' || Array.isArray(studio.courses)) return false;
    if (!Object.entries(studio.courses).every(([key, course]) => ['facilitation', 'ai'].includes(key) && course && ['draft', 'ready'].includes(course.stage) && count(course.reach))) return false;
  }
  if (phase === 'career-month' && !(validLedger(item.lastMonth) && count(item.lastMonth.number) && Number.isSafeInteger(item.lastMonth.cash))) return false;
  if (!['youtube', 'social'].every((source) => item.channels?.[source] && ['audience', 'exposure', 'carry'].every((key) => count(item.channels[source][key])))) return false;
  if (!['teaching', 'response', 'sales'].every((key) => count(item.skills?.[key]))) return false;
  if (!Array.isArray(item.leads) || item.leads.length > 150 || !Array.isArray(item.contacts) || !item.booked || typeof item.booked !== 'object') return false;
  const ids = new Set();
  for (const entry of item.leads) {
    if (!entry || !/^\d+$/.test(entry.id) || ids.has(entry.id) || Number(entry.id) >= item.nextId || !leadStages.has(entry.stage) || !leadSources.has(entry.source)
      || !text(entry.client, 100) || !text(entry.target, 120) || !count(entry.fee) || !count(entry.due)
      || (entry.baseFee !== undefined && !count(entry.baseFee)) || (entry.budget !== undefined && (!count(entry.budget) || entry.budget < entry.fee))
      || (entry.minutes !== undefined && (!count(entry.minutes) || entry.minutes === 0))
      || (entry.monthly !== undefined && (!entry.monthly || typeof entry.monthly.fit !== 'boolean' || typeof entry.monthly.waiting !== 'boolean' || !text(entry.monthly.message, 215) || !text(entry.monthly.concern, 150)))
      || (entry.type !== undefined && !leadTypes.includes(entry.type))
      || (entry.participants !== undefined && (!count(entry.participants) || entry.participants === 0 || entry.participants > 100))
      || (entry.far !== undefined && typeof entry.far !== 'boolean')
      || (entry.expansion != null && !['facilitation', 'ai'].includes(entry.expansion))
      || (entry.proposedFee !== undefined && (!count(entry.proposedFee) || entry.proposedFee < 1 || entry.proposedFee > 1000))
      || (entry.reply !== undefined && !text(entry.reply, 350))
      || (entry.asked !== undefined && typeof entry.asked !== 'boolean')
      || (entry.askCount !== undefined && !count(entry.askCount))
      || (entry.rating !== undefined && (!count(entry.rating) || entry.rating > 100))
      || (entry.dialogue !== undefined && !validDialogue(entry.dialogue))
      || (entry.scopeReady !== undefined && typeof entry.scopeReady !== 'boolean')
      || (entry.wordingDeferred !== undefined && typeof entry.wordingDeferred !== 'boolean')
      || (entry.plan !== undefined && !validLessonPlan(entry.plan, lessonRequest(entry).total))
      || (entry.lessonExercise !== undefined && (!entry.lessonExercise || !text(entry.lessonExercise.task, 200) || !text(entry.lessonExercise.deliverable, 200)))
      || (entry.lessonReview !== undefined && (!entry.lessonReview || !count(entry.lessonReview.planImpact) || !count(entry.lessonReview.incidentImpact)
        || (entry.lessonReview.participant !== undefined && !text(entry.lessonReview.participant, 300)) || (entry.lessonReview.organizer !== undefined && !text(entry.lessonReview.organizer, 300))
        || !Array.isArray(entry.lessonReview.notes) || entry.lessonReview.notes.length !== 4 || !entry.lessonReview.notes.every((row) => row && Object.hasOwn(blocks, row.stage) && text(row.message, 430))))
      || (entry.workshop !== undefined && typeof entry.workshop !== 'boolean')) return false;
    ids.add(entry.id);
  }
  if (item.growth?.program?.stage === 'booked' && !item.leads.some((entry) => entry.id === item.growth.program.jobId && entry.type === 'own' && entry.stage === 'booked')) return false;
  if (phase === 'career-live') {
    const live = item.session;
    if (!live || !['screen', 'levels', 'pushback'].includes(live.kind) || !(live.lesson ? [0, 1, 2] : [0, 1]).includes(live.turn) || !count(live.remaining) || !count(live.learning)
      || !Number.isSafeInteger(live.trust) || !text(live.last, 240) || !item.leads.some((entry) => entry.id === live.lead && entry.stage === 'booked')) return false;
    if ((live.authored !== undefined && !validIncidentPack(live.authored)) || (live.dialogue !== undefined && !validDialogue(live.dialogue))) return false;
    if (live.closingSlot !== undefined && !['closing', 'short'].includes(live.closingSlot)) return false;
    if (live.incidentSource !== undefined && (live.incidentSource !== 'library' || !live.authored || !item.incidentDraw || !item.incidentHistory)) return false;
    if (live.lesson !== undefined) {
      const total = lessonRequest(item.leads.find((entry) => entry.id === live.lead)).total;
      if (!validLessonSession(live.lesson, total) || (live.turn === 2 && (live.lesson.mode !== 'agenda' || live.lesson.index !== 3))) return false;
    }
  }
  return item.contacts.every((contact) => contact && text(contact.name, 100) && count(contact.trust) && contact.trust <= 100
    && (contact.nextWindow === undefined || count(contact.nextWindow))
    && (contact.follow === undefined || (contact.follow && count(contact.follow.fee) && count(contact.follow.minutes) && contact.follow.minutes > 0
      && ['company', 'local', 'forum'].includes(contact.follow.type) && (contact.follow.expansion === null || ['facilitation', 'ai'].includes(contact.follow.expansion)))));
}

export function validSnapshot(state) {
  if (!state || !phases.has(state.phase) || !Number.isSafeInteger(state.seed) || !count(state.week) || !count(state.hours) || !Number.isSafeInteger(state.cash)) return false;
  if (!['rehearsals', 'revisions', 'publicCount', 'localCount', 'feedback', 'reviews', 'articles', 'videos', 'sections', 'books', 'readers', 'companyWeek', 'liveTurn'].every((key) => count(state[key]))) return false;
  if (!(state.score === null || count(state.score)) || !Array.isArray(state.history) || !Array.isArray(state.liveChoices) || !state.booked || typeof state.booked !== 'object' || !text(state.last) || !text(state.news)) return false;
  const profile = state.profile;
  if (!profile || !['communication', 'tools', 'culture'].includes(profile.field) || !['woman', 'man'].includes(profile.character) || !['new', 'experienced'].includes(profile.experience)) return false;
  if (!['name', 'topic', 'audience', 'outcome'].every((key) => text(profile[key], 80) && profile[key].trim())) return false;
  if (state.phase === 'live' && (state.score === null || state.liveTurn > 1)) return false;
  if (state.phase.startsWith('follow') || state.phase.startsWith('career')) {
    const follow = state.follow;
    if (!follow || state.score === null || !count(follow.week) || !count(follow.response) || !count(follow.sales) || !followStages.has(follow.previous?.stage) || !followStages.has(follow.new?.stage)) return false;
  }
  return !state.phase.startsWith('career') || validCareer(state.career, state.phase);
}

export function readSave() {
  let stamp;
  try { stamp = localStorage.getItem(SAVE_KEY); }
  catch { return { kind: 'unavailable', stamp: null }; }
  if (stamp === null) return { kind: 'empty', stamp };
  try {
    if (stamp.length > 1_000_000) return { kind: 'invalid', stamp };
    const record = JSON.parse(stamp);
    if (record?.game === game && record.version !== VERSION) return { kind: 'unsupported', stamp };
    if (record?.game !== game || record.rules !== 'career-1' || !text(record.revision, 80) || !validSnapshot(record.state)) return { kind: 'invalid', stamp };
    return { kind: 'ready', stamp, record };
  } catch { return { kind: 'invalid', stamp }; }
}

export async function writeSave(snapshot, expected) {
  if (!validSnapshot(snapshot)) return { kind: 'invalid' };
  const write = () => {
    try {
      if (localStorage.getItem(SAVE_KEY) !== expected) return { kind: 'conflict' };
      const stamp = JSON.stringify({ game, version: VERSION, rules: 'career-1', revision: crypto.randomUUID(), state: snapshot });
      localStorage.setItem(SAVE_KEY, stamp);
      return { kind: 'saved', stamp };
    } catch { return { kind: 'unavailable' }; }
  };
  try { return navigator.locks ? await navigator.locks.request(SAVE_KEY, write) : write(); }
  catch { return { kind: 'unavailable' }; }
}
