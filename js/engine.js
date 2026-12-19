/* Moteur coach : conversion des séances en watts, texte Intervals.icu, difficulté (W'bal), planification par phases.
   Générique : les séances elles-mêmes viennent de la base (table réservée au coach). */
(function (root) {
  'use strict';
  const M = root.Model || (typeof require !== 'undefined' ? require('./model.js') : null);

  function laP(r, x, fallback) { const p = M.powerAtLactate({ bw: r.bw, vo2max: r.vo2max, vlamax: r.vlamax, comp: r.comp }, x); return p || fallback; }
  function anchors(r) {
    return {
      sl1: r.lt1, sl2: r.pmlss, pma: r.pma, cp: r.cp.cp, wprime: r.cp.wprime, p1: r.p1min,
      sprint: r.sprint && r.sprint.peak ? r.sprint.peak : r.pma * 2.4,
      fatmax: r.fatmax ? r.fatmax.P : r.lt1 * 0.8,
      la2: laP(r, 2, r.lt1), la3: laP(r, 3, r.lt1 + 0.5 * (r.pmlss - r.lt1)), la4: laP(r, 4, r.lt1 + 0.75 * (r.pmlss - r.lt1))
    };
  }

  // Séance à plat : [{d, lo, hi, p, free, cad, ramp, block}]
  function expand(level, a) {
    const out = [];
    for (const b of level.blocks) for (let i = 0; i < (b.reps || 1); i++) for (const s of b.steps) {
      const base = a[s.a] || a.sl2;
      const lo = base * s.lo, hi = base * (s.hi == null ? s.lo : s.hi);
      out.push({ d: s.d, lo, hi, p: s.ramp ? (lo + hi) / 2 : (lo + hi) / 2, free: !!s.free, cad: s.cad || null, ramp: !!s.ramp, block: b.name });
    }
    return out;
  }

  const dur = s => { const m = Math.floor(s / 60), r = s % 60; if (s >= 3600) { const h = Math.floor(s / 3600), mm = Math.round((s % 3600) / 60); return mm ? `${h}h${mm}m` : `${h}h`; } return m && r ? `${m}m${r}s` : m ? `${m}m` : `${r}s`; };
  const R = x => Math.round(x);

  function stepLine(s, a) {
    const base = a[s.a] || a.sl2, lo = R(base * s.lo), hi = R(base * (s.hi == null ? s.lo : s.hi));
    let t = `- ${dur(s.d)} `;
    if (s.free) t += 'freeride';
    else if (s.ramp) t += `ramp ${lo}-${hi}w`;
    else t += lo === hi ? `${lo}w` : `${lo}-${hi}w`;
    if (s.cad) t += ` ${s.cad[0]}-${s.cad[1]}rpm`;
    return t;
  }

  function toIntervals(w, level, a) {
    const lines = [`${w.name}, ${level.label}. ${w.cues || ''}`.trim(), ''];
    for (const b of level.blocks) {
      lines.push(b.reps > 1 ? `${b.name} ${b.reps}x` : b.name);
      for (const s of b.steps) lines.push(stepLine(s, a));
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  // Difficulté : réserve anaérobie minimale (W'bal), charge, temps passé haut
  function assess(level, r) {
    const a = anchors(r), steps = expand(level, a);
    const wb = M.wbal(steps, a.cp, a.wprime), ld = M.load(steps, a.sl2);
    let tVo2 = 0, tSeuil = 0, tAna = 0, tHard = 0;
    for (const s of steps) {
      if (s.p >= 0.9 * a.pma && s.p < 1.25 * a.pma) tVo2 += s.d;
      if (s.p >= 0.93 * a.sl2 && s.p < 0.9 * a.pma) tSeuil += s.d;
      if (s.p >= 1.25 * a.pma) tAna += s.d;
      if (s.p >= 0.85 * a.sl2) tHard += s.d;
    }
    const strain = Math.max(0, Math.min(1.15, 1 - wb.minFrac)) / 1.15;
    const loadC = Math.min(1, ld.tss / 220), densC = Math.min(1, tHard / 5400);
    const score = Math.max(1, Math.min(10, Math.round(10 * Math.max(strain, 0.55 * loadC + 0.45 * densC, loadC * 0.9))));
    let verdict, cls;
    if (wb.minFrac < 0.03) { verdict = 'Probablement infaisable avec le profil actuel'; cls = 'bad'; }
    else if (wb.minFrac < 0.2) { verdict = 'Très dure, à la limite'; cls = 'warn'; }
    else if (wb.minFrac < 0.45 || tSeuil > 2400) { verdict = 'Exigeante mais faisable'; cls = 'ok'; }
    else { verdict = 'Confortable'; cls = 'ok'; }
    return { score, verdict, cls, minFrac: wb.minFrac, trace: wb.trace, tss: ld.tss, np: ld.np, intensity: ld.if, kj: ld.kj, duration: ld.duration, tVo2, tSeuil, tAna, steps };
  }

  // ---------- Planification ----------
  const DAY = 86400000;
  const toDate = iso => new Date(iso + 'T00:00:00Z');
  const iso = d => d.toISOString().slice(0, 10);
  const addDays = (isoStr, n) => iso(new Date(toDate(isoStr).getTime() + n * DAY));
  const monday = isoStr => { const d = toDate(isoStr); const wd = (d.getUTCDay() + 6) % 7; return iso(new Date(d.getTime() - wd * DAY)); };

  const GOALS = {
    vo2: { name: 'Monter la VO2max et la PMA', dev: 'Développement VO2max' },
    vla_down: { name: 'Baisser la VLamax', dev: 'Développement aérobie, VLamax en baisse' },
    vla_up: { name: 'Monter la VLamax et la puissance explosive', dev: 'Développement anaérobie' },
    seuil: { name: 'Monter le seuil (SL2)', dev: 'Développement du seuil' },
    endurance: { name: 'Construire l\'endurance', dev: 'Développement de l\'endurance' }
  };
  const PHASES = {
    base: { name: 'Préparation générale', desc: 'Volume sous SL1, tempo et sweet spot. On construit le socle aérobie et la tolérance à la charge.' },
    dev: { name: 'Développement', desc: 'Le bloc ciblé sur l\'objectif. Deux à trois séances clés par semaine, charge qui monte sur trois semaines puis une semaine allégée.' },
    spec: { name: 'Pré-compétition', desc: 'Intensités et enchaînements de la course visée. Le volume baisse un peu, la qualité monte.' },
    taper: { name: 'Affûtage', desc: 'Volume réduit de 40 à 60 %, intensité conservée par de courts rappels. La fraîcheur remonte, la forme reste.' }
  };

  // Séances clés par phase et objectif : [id de bibliothèque, décalage de niveau]
  function keySessions(phase, goal, weekInPhase, weeksInPhase) {
    const third = weeksInPhase ? Math.min(2, Math.floor(3 * weekInPhase / weeksInPhase)) : 0;
    if (phase === 'base') {
      if (goal === 'vla_down') return ['sst-force', 'tempo', 'fatmax'];
      if (goal === 'vla_up') return ['sweetspot', 'sprints', 'tempo'];
      return ['sweetspot', 'tempo', 'fatmax'];
    }
    if (phase === 'dev') {
      if (goal === 'vo2') return [['3030', 'pma-court', 'pma-long'][third], weekInPhase % 2 ? 'overunder' : 'seuil', 'sweetspot'];
      if (goal === 'vla_down') return ['sst-force', 'seuil', 'fatmax'];
      if (goal === 'vla_up') return ['sprints', 'anaerobie', 'pma-long'];
      if (goal === 'seuil') return ['seuil', 'overunder', 'sweetspot'];
      return ['sweetspot', 'tempo', 'seuil'];
    }
    if (phase === 'spec') return ['course-sim', goal === 'vla_up' ? 'sprint-fatigue' : '4020', 'seuil'];
    return ['pma-court', 'activation', 'recup'];
  }

  function buildPlan(opts, library) {
    const byId = {}; library.forEach(w => { byId[w.id] = w; });
    const start = monday(opts.start), peakWeek = monday(opts.peak);
    const nWeeks = Math.max(1, Math.round((toDate(peakWeek) - toDate(start)) / (7 * DAY)) + 1);
    const taperW = nWeeks >= 10 ? 2 : 1;
    const specW = nWeeks >= 12 ? 3 : nWeeks >= 7 ? 2 : nWeeks >= 4 ? 1 : 0;
    let devW = Math.min(8, Math.max(0, nWeeks - taperW - specW));
    let baseW = Math.max(0, nWeeks - taperW - specW - devW);
    if (baseW > 0 && baseW < 2) { devW += baseW; baseW = 0; }
    const order = [['base', baseW], ['dev', devW], ['spec', specW], ['taper', taperW]].filter(x => x[1] > 0);
    const phases = []; let cursor = start;
    for (const [id, n] of order) { phases.push({ id, name: id === 'dev' ? GOALS[opts.goal].dev : PHASES[id].name, desc: PHASES[id].desc, start: cursor, end: addDays(cursor, n * 7 - 1), weeks: n }); cursor = addDays(cursor, n * 7); }

    const hard = Math.max(1, Math.min(3, opts.hard || 2));
    const longIdx = Math.max(0, Math.min(5, Math.round(((opts.hours || 8) - 5) / 2)));
    const weeks = []; let wk = 0, loadWeek = 0; const progress = {};
    for (const ph of phases) {
      for (let i = 0; i < ph.weeks; i++, wk++) {
        const ws = addDays(start, wk * 7);
        const isTaper = ph.id === 'taper';
        const recovery = !isTaper && ph.id !== 'spec' && (loadWeek % 4 === 3);
        const keys = keySessions(ph.id, opts.goal, i, ph.weeks);
        const sessions = [];
        const lvl = (id, bump) => { const w = byId[id]; if (!w) return 0; const cur = progress[id] || 0; const v = Math.max(0, Math.min(w.levels.length - 1, cur + (bump || 0))); return v; };
        const put = (dayOffset, id, level, role) => { const w = byId[id]; if (!w) return; const l = Math.max(0, Math.min(w.levels.length - 1, level)); sessions.push({ date: addDays(ws, dayOffset), lib: id, level: l, role, title: `${w.name}, ${w.levels[l].label}` }); };
        if (isTaper) {
          const last = i === ph.weeks - 1;
          put(1, 'pma-court', 0, 'clé'); put(2, 'recup', 0, 'récup');
          if (!last) { put(3, 'seuil', 0, 'clé'); put(5, 'endurance', Math.max(0, longIdx - 2), 'endurance'); }
          else { const race = toDate(opts.peak); const d = Math.round((race - toDate(ws)) / DAY); if (d >= 2) put(d - 1, 'activation', 0, 'activation'); if (d >= 0 && d <= 6) put(d, 'echauffement-course', 0, 'jour de course'); if (d >= 4) put(3, 'recup', 0, 'récup'); }
        } else {
          const n = recovery ? 1 : hard;
          const days = [1, 3, 5];
          for (let k = 0; k < n; k++) { const id = keys[k]; put(days[k], id, recovery ? lvl(id) - 2 : lvl(id), 'clé'); if (!recovery) progress[id] = (progress[id] || 0) + 1; }
          put(2, 'recup', recovery ? 0 : 1, 'récup');
          if (n < 3) put(5, 'endurance', Math.max(0, longIdx - (recovery ? 2 : 1)), 'endurance');
          put(6, 'endurance', recovery ? Math.max(0, longIdx - 2) : Math.min(5, longIdx + Math.floor(loadWeek % 4 / 2)), 'endurance longue');
          loadWeek = recovery ? loadWeek + 1 : loadWeek + 1;
        }
        sessions.sort((x, y) => x.date < y.date ? -1 : 1);
        weeks.push({ n: wk + 1, start: ws, phase: ph.id, phaseName: ph.name, recovery, sessions });
      }
    }
    return { goal: opts.goal, goalName: GOALS[opts.goal].name, start, peak: opts.peak, phases, weeks };
  }

  function currentPhase(plan, today) {
    if (!plan || !plan.phases) return null;
    return plan.phases.find(p => today >= p.start && today <= p.end) || null;
  }

  const Engine = { anchors, expand, toIntervals, assess, buildPlan, currentPhase, GOALS, PHASES, addDays, monday, dur };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
