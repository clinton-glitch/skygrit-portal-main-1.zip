import { allFaqs, faqGroups } from "../data/faq";
import type { Faq } from "../data/faq";

/* Finds the FAQ entry that best fits what someone typed. It only ever gives answers from the FAQ document,
   and says so when it has none. There is no AI service behind it. */

export type Reply = { text?: string; faq?: Faq; suggest: string[]; contact?: boolean };

const STOP = new Set("a an and are as at be been by can could did do does for from get give has have how i if in is it its me my need of on or want our please should so tell that the their them there they this to us was we what when where which who why will with would you your about skygrit airline airlines any work".split(" "));

/* Words people use, mapped to the words the FAQ uses. */
const SAME: Record<string, string> = {
  price: "cost", prices: "cost", pricing: "cost", fee: "cost", fees: "cost", expensive: "cost", charge: "cost", charges: "cost", subscription: "cost", budget: "cost", pay: "payment", paid: "payment", payout: "payment", bank: "payment", card: "payment",
  cancel: "cancellation", cancelled: "cancellation", canceled: "cancellation", late: "delay", delayed: "delay", rebook: "rebooking", reroute: "rebooking", rerouting: "rebooking", hotel: "accommodation",
  secure: "protect", safe: "protect", safety: "protect", security: "protect", privacy: "protect", private: "protect", encrypted: "protect", encryption: "protect", ndpr: "protect", gdpr: "protect", data: "information",
  api: "integrate", apis: "integrate", integration: "integrate", connect: "integrate", pss: "integrate", amadeus: "integrate", sabre: "integrate", plug: "integrate",
  try: "pilot", trial: "pilot", poc: "pilot", test: "pilot", start: "started", begin: "started", onboard: "started", onboarding: "started", signup: "started", join: "started", implement: "started", setup: "started",
  status: "track", follow: "track", tracking: "track", customise: "customised", customize: "customised", customized: "customised", custom: "customised", brand: "customised", logo: "customised", branding: "customised", whitelabel: "customised",
  automatic: "automatically", automated: "automatically", automate: "automatically", automation: "automatically", approve: "automatically", approval: "automatically",
  agent: "agencies", agents: "agencies", agency: "agencies", ota: "agencies", otas: "agencies", wakanow: "agencies", partnership: "partner", partners: "partner", reseller: "partner",
  instantly: "instant", fast: "instant", quickly: "instant", quick: "instant", long: "instant", money: "revenue", profit: "revenue", income: "revenue", earn: "revenue", sales: "revenue", staff: "teams", team: "teams", centre: "support", center: "support", calls: "support", call: "support",
  entitled: "entitlements", eligible: "entitlements", eligibility: "entitlements", rights: "entitlements", compensated: "compensation", rules: "control", policy: "control", policies: "control", configure: "control", business: "segments", corporate: "segments",
};
const stem = (w: string) => w.replace(/(ies)$/, "y").replace(/(ations?|ing|ments?|ed|es|s)$/, "");
const words = (text: string) =>
  text.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w)).map((w) => stem(SAME[w] ?? SAME[w.replace(/s$/, "")] ?? w)).filter((w) => w.length > 1);

const index = allFaqs.map((faq) => ({ faq, q: new Set(words(faq.q)), a: new Set(words([...faq.a, ...(faq.list ?? []), faq.after ?? ""].join(" "))) }));
/* Rare words tell us more than common ones. A word the FAQ never uses counts a little against a match. */
const weight = (w: string) => {
  const found = index.filter((e) => e.q.has(w) || e.a.has(w)).length;
  return found ? Math.log(1 + index.length / (1 + found)) : 1.3;
};

const q = (n: number) => allFaqs[n - 1].q;
export const openers = [q(1), q(4), q(25), q(26)];

const nextTo = (faq: Faq) => faqGroups.find((g) => g.items.includes(faq))!.items.filter((i) => i !== faq).slice(0, 2).map((i) => i.q);

export function answer(input: string): Reply {
  const text = input.trim();
  const exact = allFaqs.find((f) => f.q.toLowerCase().replace(/\?$/, "") === text.toLowerCase().replace(/\?$/, ""));
  if (exact) return { faq: exact, suggest: nextTo(exact) };

  if (/^(hi|hello|hey|good (morning|afternoon|evening)|how far)\b[\s!.,]*(there)?[\s!.,]*$/i.test(text)) return { text: "Hello! What would you like to know about Skygrit?", suggest: openers };
  if (/^(thanks?|thank you|ok(ay)?|great|cool|nice|bye)\b.{0,20}$/i.test(text)) return { text: "You're welcome. Ask me anything else about Skygrit.", suggest: [] };
  if (/\b(human|person|someone|whatsapp|phone|call you|email|contact|speak|talk to)\b/i.test(text)) return { text: "You can reach the Skygrit team directly.", suggest: [], contact: true };
  if (/\b(demo|demonstration)\b/i.test(text)) return { text: "The team can show you Skygrit with your own routes and rules. Email or message them to set it up.", suggest: [q(24), q(25)], contact: true };
  /* Someone asking about their own trip needs their airline. */
  if (/\bmy (own )?(flight|refund|booking|ticket|money|request|bag|baggage|seat|compensation|hotel)\b/i.test(text) || /\b(pnr|booking reference)\b.*\d/i.test(text))
    return { text: "I can't see bookings or requests, so please contact the airline you booked with. They handle your flight, refund and any request you've sent.", suggest: [q(9), q(11)] };

  if (/^who (is|are|can|should).*\b(for|use|uses|using)\b/i.test(text)) return answer(q(5));
  if (/\b(hotels?|accommodation|stranded|overnight)\b/i.test(text) && !/\bchoose\b/i.test(text)) return answer(q(3));
  if (/\bwhat (do(es)?|can) (you|it|skygrit|this) do\b/i.test(text)) return answer(q(1));

  const asked = [...new Set(words(text))];
  const total = asked.reduce((n, w) => n + weight(w), 0);
  const ranked = index
    .map(({ faq, q, a }) => ({ faq, score: asked.reduce((n, w) => n + weight(w) * (q.has(w) ? 1 : a.has(w) ? 0.5 : 0), 0) }))
    .sort((x, y) => y.score - x.score);
  const best = ranked[0];
  if (total && best.score / total >= 0.38) {
    const close = ranked.slice(1, 3).filter((r) => r.score > best.score * 0.5).map((r) => r.faq.q);
    return { faq: best.faq, suggest: close.length ? close : nextTo(best.faq) };
  }
  return {
    text: "I don't have an answer to that in the Skygrit FAQ. The team can help, or one of these may be close.",
    suggest: best.score > 0 ? ranked.slice(0, 3).map((r) => r.faq.q) : openers.slice(0, 3),
    contact: true,
  };
}
