/* =====================================================================
   The Impossible Ideal : generative grammar (RiTa)

   Five sliders (0-100) set a partner. Each value becomes a level:
     low  : 0-33     mid : 34-66     high : 67-100
   Every trait+level has its own rule.
   When two settings contradict each other, a CONTRADICTION rule fuses
   them into one sentence and both single-trait rules are dropped.
   The closing line depends on how many contradictions were found.

   Subjects are always the name (singular), so verbs always agree.
   Pronouns only appear as object / possessive: $them $their $themself
   ===================================================================== */

const TRAITS = ["obedience","independence","affection","jealousy","disagreement"];

const TRAIT_RULES = {
  obedience: {
    low:  "$name does what $they_want, not what you ask. | $name rarely does as $they_is told. | $name has never once followed one of your plans.",
    mid:  "$name listens to you, and sometimes does what you ask. | $name goes along with you when it matters.",
    high: "$name does whatever you ask. | $name has never said no to you. | $name follows your plans without asking why."
  },
  independence: {
    low:  "$name cannot get through a day without you. | $name asks you before every small decision. | $name has no life that does not include you.",
    mid:  "$name has friends of $their own, and still comes home to you. | $name spends some evenings alone, and tells you about them.",
    high: "$name has a whole life you are not part of. | $name makes every decision alone. | $name needs nothing from anyone, including you."
  },
  affection: {
    low:  "$name rarely says how $they_feel. | $name keeps a careful distance, even in bed. | $name has said I love you once, by accident.",
    mid:  "$name holds your hand when no one is looking. | $name says I love you before hanging up, most nights.",
    high: "$name tells you $they_love you every hour. | $name cannot stop touching your hair. | $name writes your name in the margins of everything."
  },
  jealousy: {
    low:  "$name does not mind who you spend your nights with. | $name never asks where you were.",
    mid:  "$name goes quiet when you mention someone new. | $name remembers the names of everyone you talk about.",
    high: "$name wants to know where you are at all times. | $name cannot stand it when you talk to anyone else. | $name reads your messages while you sleep."
  },
  disagreement: {
    low:  "$name has never disagreed with you. | $name agrees before you finish speaking. | $name thinks exactly what you think.",
    mid:  "$name argues with you sometimes, and apologizes first. | $name tells you when you are wrong, gently.",
    high: "$name argues with everything you say. | $name enjoys proving you wrong. | $name never lets a fight end."
  }
};

/* Each contradiction: which two settings collide, and the fused sentences.
   Checked in this order; a trait can only be used once. */
const CONTRADICTIONS = [
  { a:["obedience","high"], b:["independence","high"],
    rule:"$name does everything you ask, entirely on $their own terms. | $name obeys you completely and needs nothing from you. | $name follows you everywhere, alone." },
  { a:["obedience","high"], b:["disagreement","high"],
    rule:"$name argues with everything you say, then does it anyway. | $name tells you that you are wrong and obeys you in the same breath." },
  { a:["independence","high"], b:["jealousy","high"],
    rule:"$name never needs you, and cannot let you out of $their sight. | $name lives a life without you and keeps watch over yours." },
  { a:["independence","high"], b:["disagreement","low"],
    rule:"$name thinks entirely for $themself, and always arrives at exactly what you think. | $name has a mind of $their own that only ever agrees with yours." },
  { a:["affection","low"], b:["jealousy","high"],
    rule:"$name barely touches you, and would not survive you leaving. | $name will not say I love you, and will not let anyone else say it either." },
  { a:["independence","low"], b:["obedience","low"],
    rule:"$name cannot live without you, and will not listen to a word you say. | $name needs you for everything and does nothing you ask." },
  { a:["affection","high"], b:["independence","high"],
    rule:"$name adores you every hour of a day you are never in. | $name loves you endlessly, from very far away." },
  { a:["jealousy","low"], b:["affection","high"],
    rule:"$name would die for you, and does not care where you sleep tonight. | $name loves you more than anything, and would not notice if you were gone." },
  { a:["disagreement","low"], b:["obedience","low"],
    rule:"$name agrees with every word you say and does none of it. | $name nods at all of your plans and follows none of them." }
];

const CLOSINGS = [
  "Someone like $them could exist. | You might meet $them one day.",                                             // 0
  "Someone almost like $them might exist. | You would have to forgive one thing about $them.",                    // 1
  "No one quite like $them has ever existed. | You will keep looking for $them.",                                 // 2
  "You would recognize $them anywhere. You will never meet $them. | $name exists only in this sentence."          // 3+
];

const PRONOUNS = {
  he:   { them:"him",  their:"his",   themself:"himself",  they_is:"he is",    they_feel:"he feels",  they_love:"he loves",  they_want:"he wants"  },
  she:  { them:"her",  their:"her",   themself:"herself",  they_is:"she is",   they_feel:"she feels", they_love:"she loves", they_want:"she wants" },
  they: { them:"them", their:"their", themself:"themself", they_is:"they are", they_feel:"they feel", they_love:"they love", they_want:"they want" }
};

function level(v){ return v <= 33 ? "low" : v >= 67 ? "high" : "mid"; }

/* Build the rules object for the current settings. Returned so it can be shown. */
function buildRules(settings, name, pron){
  const lv = {};
  TRAITS.forEach(t => lv[t] = level(settings[t]));

  // a trait may take part in several contradictions (max 4),
  // but once it is in any contradiction its single-trait sentence is dropped
  const used = new Set();
  const found = [];
  CONTRADICTIONS.forEach(c => {
    const [ta, la] = c.a, [tb, lb] = c.b;
    if (found.length < 4 && lv[ta] === la && lv[tb] === lb){
      used.add(ta); used.add(tb); found.push(c);
    }
  });

  const rules = {};
  const p = PRONOUNS[pron] || PRONOUNS.they;
  Object.assign(rules, p);
  rules.name = name;

  const seq = [];
  TRAITS.forEach(t => {
    if (!used.has(t)){ rules[t] = TRAIT_RULES[t][lv[t]]; seq.push("$" + t); }
  });
  found.forEach((c, i) => { rules["contradiction" + (i+1)] = c.rule; seq.push("$contradiction" + (i+1)); });

  rules.closing = CLOSINGS[Math.min(found.length, 3)];
  rules.start = seq.join(" ") + " $closing";
  return { rules, levels: lv, contradictions: found.length, seq: seq.map(x => x.slice(1)).concat("closing") };
}

/* After expansion: keep the name in sentences 1 and 4, use a pronoun elsewhere.
   For "they" the first verb is turned back to its plural form (does -> do). */
const ADVERBS = new Set(["never","rarely","barely","always","still","sometimes"]);
function plural(v){
  const map = { does:"do", has:"have", is:"are", goes:"go" };
  if (map[v]) return map[v];
  if (/(ch|sh|ss|x)es$/.test(v)) return v.slice(0,-2);
  if (/s$/.test(v) && !/ss$/.test(v)) return v.slice(0,-1);
  return v;
}
function vary(segs, name, pron){
  const subj = { he:"He", she:"She", they:"They" }[pron] || "They";
  let n = 0;
  return segs.map(seg => {
    const sentences = seg.text.match(/[^.!?]+[.!?]+/g) || [seg.text];
    const out = sentences.map(s0 => {
      let s = s0.trim();
      if (seg.type === "closing" || !s.startsWith(name + " ")) return s;
      n++;
      if (n === 1 || n === 4) return s;
      let rest = s.slice(name.length + 1).split(" ");
      if (subj === "They"){
        const i = ADVERBS.has(rest[0]) ? 1 : 0;
        rest[i] = plural(rest[i]);
        // second verb after "and" in the same sentence: "and tells" -> "and tell"
        for (let k = 0; k < rest.length - 1; k++){
          if (rest[k] === "and"){
            const j = ADVERBS.has(rest[k+1]) ? k + 2 : k + 1;
            if (j < rest.length) rest[j] = plural(rest[j]);
          }
        }
      }
      return subj + " " + rest.join(" ");
    }).join(" ");
    return { type: seg.type, text: out };
  });
}

function generate(RiTa, settings, name, pron){
  const clean = (name || "").replace(/[|$()\[\]{}]/g, "").trim() || "Your partner";
  const built = buildRules(settings, clean, pron);
  const g = RiTa.grammar(built.rules);
  // expand each part on its own so we know which sentences are contradictions
  const segs = built.seq.map(k => ({
    type: k.startsWith("contradiction") ? "contradiction" : k === "closing" ? "closing" : "trait",
    text: g.expand({ start: k })
  }));
  const segments = vary(segs, clean, pron);
  return Object.assign({ segments, text: segments.map(x => x.text).join(" ") }, built);
}

if (typeof module !== "undefined") module.exports = { TRAITS, TRAIT_RULES, CONTRADICTIONS, CLOSINGS, buildRules, generate, level };
