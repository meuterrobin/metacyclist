/* Moteur physiologique : modèle de Mader (état stable) + profil puissance-durée.
   Pur calcul, sans DOM. Utilisable dans le navigateur (window.Model) et sous Node (tests). */
(function (root) {
  'use strict';

  // Constantes du modèle. Chaque valeur est documentée pour pouvoir être recalibrée.
  const C = {
    // Mader / Hauser et al. 2014 (Theor Biol Med Model 11:25)
    ks1: 0.0631,       // (mmol/kg)^2  demi-activation de la phosphorylation oxydative par l'ADP
    ks2: 1.331,        // (mmol/kg)^3  demi-activation de la glycolyse par l'ADP (exposant 3)
    ks4: 11.7,         // ml O2 / min / W  coût énergétique sous-maximal (rendement brut ~ 24,5 %)
    vo2rest: 5.0,      // ml/kg/min  VO2 de repos (Nolte et al. 2022)
    laO2: 0.02049,     // mmol lactate oxydé par ml O2 (Mader), rapporté au volume de distribution
    vdistRef: 0.40,    // L/kg  volume de distribution du lactate (Mader), pour l'athlète de référence
    fatRef: 0.15,      // masse grasse de l'athlète de référence (15 %)
    kel: 2.0,          // (mmol/L)^2  demi-saturation de l'oxydation du lactate (Dunst 2026, MetaboliSim)
    la1Rise: 1.0,      // mmol/L  SL1 = lactatémie de base (à 40 % de la PMA) + 1 mmol/L (définition de Coyle)
    baseFrac: 0.40,    // fraction de la PMA où l'on lit la lactatémie de base
    // Estimation de la VLamax depuis le sprint (bilan énergétique)
    ks4Sprint: 15.0,   // ml O2 / min / W  coût énergétique en sprint (rendement brut ~ 19 %)
    pcrRef: 22,        // ml O2/kg  réserve alactique (PCr) en équivalent O2, athlète de référence
    tauSprint: 20,     // s  constante de temps de la cinétique VO2 en effort all-out
    eqO2La: 3.0,       // ml O2/kg par mmol/L de lactate (di Prampero), au volume de distribution de référence
    talacDefault: 4.5, // s  durée alactique par défaut si la courbe de puissance n'est pas disponible
    talacMin: 3, talacMax: 7,
    kcalPerLO2: 4.9,   // kcal par litre d'O2
    choFloor: 0.25,    // part glucidique minimale de l'oxydation (repos / très basse intensité)
    pmaDuration: 300   // s  la PMA est la puissance 5 min du modèle CP (profil Pinot & Grappe)
  };

  // Composition corporelle -> volume de distribution et réserve alactique.
  // fatPct = null quand aucune mesure n'est disponible : on garde les valeurs de référence.
  function bodyComp(fatPct) {
    const hasFat = typeof fatPct === 'number' && fatPct > 2 && fatPct < 50;
    const lbm = hasFat ? 1 - fatPct / 100 : 1 - C.fatRef;
    const scale = lbm / (1 - C.fatRef);
    return {
      measured: hasFat,
      fatPct: hasFat ? fatPct : null,
      lbmFrac: lbm,
      vdist: C.vdistRef * scale,   // L/kg
      pcr: C.pcrRef * scale        // ml O2/kg
    };
  }

  // Modèle puissance-durée à 2 paramètres : P = CP + W'/t  (régression linéaire sur 1/t).
  // efforts : [{t: s, p: W}] (au moins 2 durées distinctes)
  function cpModel(efforts) {
    const pts = efforts.filter(e => e && e.t > 0 && e.p > 0);
    if (pts.length < 2) return null;
    const n = pts.length;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const e of pts) { const x = 1 / e.t; sx += x; sy += e.p; sxx += x * x; sxy += x * e.p; }
    const den = n * sxx - sx * sx;
    if (Math.abs(den) < 1e-12) return null;
    const wprime = (n * sxy - sx * sy) / den;
    const cp = (sy - wprime * sx) / n;
    // qualité d'ajustement
    const mean = sy / n;
    let ssTot = 0, ssRes = 0, maxErr = 0;
    for (const e of pts) {
      const pred = cp + wprime / e.t;
      ssTot += (e.p - mean) ** 2; ssRes += (e.p - pred) ** 2;
      maxErr = Math.max(maxErr, Math.abs(e.p - pred) / e.p);
    }
    return { cp, wprime, r2: ssTot > 0 ? 1 - ssRes / ssTot : 1, maxErrPct: maxErr * 100, n };
  }

  function powerAt(cp, t) { return cp.cp + cp.wprime / t; }

  // VO2max (ml/kg/min) depuis la PMA : relation linéaire du modèle (ks4, VO2 repos)
  function vo2maxFromPMA(pma, bw) { return pma * C.ks4 / bw + C.vo2rest; }
  function pmaFromVO2max(vo2max, bw) { return (vo2max - C.vo2rest) * bw / C.ks4; }

  // Intégrale de la VO2 (ml/kg) sur t secondes, cinétique mono-exponentielle vers VO2max
  function aerobicIntegral(vo2max, t, tau) {
    return (C.vo2rest * t + (vo2max - C.vo2rest) * (t - tau * (1 - Math.exp(-t / tau)))) / 60;
  }

  // Estimation de la VLamax (mmol/L/s) depuis un sprint all-out.
  // sprint : {pMean W, t s, talac s|null}
  function vlamaxFromSprint(sprint, vo2max, bw, comp) {
    const t = sprint.t;
    const talac = clamp(sprint.talac == null ? C.talacDefault : sprint.talac, C.talacMin, C.talacMax);
    const demand = sprint.pMean * C.ks4Sprint / 60 * t / bw + C.vo2rest / 60 * t; // ml O2/kg
    const aero = aerobicIntegral(vo2max, t, C.tauSprint);
    const pcr = comp.pcr;
    let lactic = demand - aero - pcr;
    const eq = C.eqO2La * comp.vdist / C.vdistRef;   // ml O2/kg par mmol/L
    const dLa = Math.max(lactic, 0) / eq;
    const vlamax = dLa / (t - talac);
    return {
      vlamax, dLa, talac, demand, aero, pcr, lactic: Math.max(lactic, 0),
      shares: { aero: aero / demand, pcr: pcr / demand, lactic: Math.max(lactic, 0) / demand },
      clipped: lactic <= 0
    };
  }

  // État stable à une puissance P (W). Retourne null au-dessus de la PMA (pas d'état stable).
  function steadyState(P, a) {
    const vo2ss = P * C.ks4 / a.bw + C.vo2rest;                 // ml/kg/min
    if (vo2ss >= a.vo2max) return null;
    const adp = Math.sqrt(C.ks1 * vo2ss / (a.vo2max - vo2ss));  // mmol/kg
    const vlass = 60 * a.vlamax / (1 + C.ks2 / Math.pow(adp, 3)); // mmol/L/min production glycolytique
    const oxmax = C.laO2 / a.comp.vdist * vo2ss;                // mmol/L/min oxydation maximale
    const pd = oxmax - vlass;
    const la = pd > 0 ? Math.sqrt(C.kel * vlass / pd) : Infinity;
    const fGly = Math.min(1, vlass / oxmax);
    const fCho = Math.min(1, C.choFloor + (1 - C.choFloor) * fGly);
    const kcalMin = vo2ss * a.bw / 1000 * C.kcalPerLO2;
    return {
      P, vo2ss, pctVo2max: vo2ss / a.vo2max, adp, vlass, oxmax, pd, la, fGly, fCho,
      kcalMin, choGh: fCho * kcalMin * 60 / 4.1, fatGh: (1 - fCho) * kcalMin * 60 / 9.3
    };
  }

  // Bissection générique sur P dans [lo, hi] pour f(P) croissante traversant 0
  function bisect(f, lo, hi, it) {
    let flo = f(lo);
    for (let i = 0; i < (it || 60); i++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // Puissance à l'état stable maximal de lactate (SL2 du modèle) : production = oxydation maximale
  function solveMLSS(a) {
    const pma = pmaFromVO2max(a.vo2max, a.bw);
    const f = P => { const s = steadyState(P, a); return s ? -s.pd : 1; }; // croissante
    if (f(1) > 0) return null;
    return bisect(f, 1, pma - 0.01);
  }

  // Puissance où la lactatémie stable dépasse de C.la1Rise la valeur de base (SL1 du modèle)
  function solveLT1(a, pmlss) {
    const pma = pmaFromVO2max(a.vo2max, a.bw);
    const base = steadyState(pma * C.baseFrac, a);
    const target = (base ? base.la : 0.5) + C.la1Rise;
    const f = P => { const s = steadyState(P, a); return s ? s.la - target : 1; };
    if (f(1) > 0) return null;
    return { P: bisect(f, 1, pmlss), la: target, base: base ? base.la : null };
  }


  // Puissance où la lactatémie stable atteint une valeur cible (mmol/L), sous SL2
  function powerAtLactate(a, target) {
    const sl2 = solveMLSS(a); if (!sl2) return null;
    const f = P => { const s = steadyState(P, a); return s ? s.la - target : 1; };
    if (f(1) > 0) return null;
    return bisect(f, 1, sl2);
  }

  // Analyse complète d'un test.
  // input : { bw, fatPct|null, sprints:[{pMean,t,peak,talac}], efforts:[{t,p,hr}], hrmax }
  function analyze(input) {
    const bw = input.bw;
    const comp = bodyComp(input.fatPct);
    const notes = [];
    const cp = cpModel(input.efforts);
    if (!cp) return { error: 'Il faut au moins deux efforts de durée différente (3, 6 ou 12 min).' };
    if (cp.wprime < 0) notes.push("W' négatif : les efforts longs sont plus puissants que les courts, un effort n'était pas maximal.");
    if (cp.maxErrPct > 4) notes.push(`Ajustement puissance-durée imprécis (écart max ${cp.maxErrPct.toFixed(1)} %) : un des efforts est probablement mal calibré ou non maximal.`);
    const pma = powerAt(cp, C.pmaDuration);
    const vo2max = vo2maxFromPMA(pma, bw);
    const a = { bw, vo2max, comp };

    // Sprint : on retient le meilleur des deux
    let sprintRes = null, sprint = null;
    const sprints = (input.sprints || []).filter(s => s && s.pMean > 0 && s.t > 0);
    if (sprints.length) {
      sprint = sprints.reduce((b, s) => (s.pMean > b.pMean ? s : b));
      if (sprints.length >= 2) {
        const [s1, s2] = sprints;
        const diff = Math.abs(s1.pMean - s2.pMean) / Math.max(s1.pMean, s2.pMean);
        if (diff > 0.08) notes.push(`Les deux sprints diffèrent de ${(diff * 100).toFixed(0)} % : récupération insuffisante ou premier sprint sous-maximal.`);
      } else notes.push('Un seul sprint analysé : le protocole en prévoit deux.');
      sprintRes = vlamaxFromSprint(sprint, vo2max, bw, comp);
      a.vlamax = sprintRes.vlamax;
      if (sprintRes.clipped) notes.push('Sprint trop faible pour le modèle : VLamax non estimable, vérifier le fichier.');
    } else {
      notes.push('Pas de sprint : VLamax non estimée, seuils calculés avec une VLamax de 0,5 mmol/L/s.');
      a.vlamax = 0.5;
    }
    if (!comp.measured) notes.push('Composition corporelle non mesurée : volume de distribution de référence (15 % de masse grasse).');

    const pmlss = solveMLSS(a);
    const lt1Res = pmlss ? solveLT1(a, pmlss) : null;
    const lt1 = lt1Res ? lt1Res.P : null;
    const ssMLSS = pmlss ? steadyState(pmlss * 0.97, a) : null; // 97 % de SL2 : la courbe diverge par construction à SL2
    const ssLT1 = lt1 ? steadyState(lt1, a) : null;

    // Triangulation CP vs SL2
    const ratio = pmlss ? cp.cp / pmlss : null;
    let agreement = null;
    if (ratio != null) {
      if (ratio >= 0.97 && ratio <= 1.10) agreement = 'bon';
      else if (ratio >= 0.92 && ratio <= 1.16) agreement = 'moyen';
      else agreement = 'faible';
      if (agreement !== 'bon') notes.push(`CP (${cp.cp.toFixed(0)} W) et SL2 modèle (${pmlss.toFixed(0)} W) s'écartent de ${((ratio - 1) * 100).toFixed(0)} % : résultat à confirmer par un nouveau test.`);
    }

    // SV2 ≈ CP (point de compensation respiratoire) ; SV1 ≈ SL1
    const sv2 = cp.cp;
    const sv1 = lt1;

    // Carburants et FatMax
    let fatmax = null, maxFat = -1;
    if (pmlss) {
      for (let P = 40; P < pmlss; P += 2) {
        const s = steadyState(P, a);
        if (s && s.fatGh > maxFat) { maxFat = s.fatGh; fatmax = { P, fatGh: s.fatGh, choGh: s.choGh, pctVo2max: s.pctVo2max }; }
      }
    }

    // Courbes
    const curve = [];
    if (pmlss) {
      const top = Math.min(pma * 0.995, pmlss * 1.0);
      for (let P = 40; P <= top; P += Math.max(2, Math.round(top / 80))) {
        const s = steadyState(P, a); if (s) curve.push({ P, la: Math.min(s.la, 12), vlass: s.vlass, oxmax: s.oxmax, choGh: s.choGh, fatGh: s.fatGh, fCho: s.fCho });
      }
    }
    // Sensibilité : SL2 en fonction de la VLamax (VO2max fixée) et de la VO2max (VLamax fixée)
    const whatIfVla = [], whatIfVo2 = [];
    for (let v = 0.2; v <= 1.0001; v += 0.05) { const p = solveMLSS({ bw, vo2max, comp, vlamax: v }); if (p) whatIfVla.push({ vlamax: +v.toFixed(2), pmlss: p }); }
    for (let d = -10; d <= 10.01; d += 2) { const p = solveMLSS({ bw, vo2max: vo2max + d, comp, vlamax: a.vlamax }); if (p) whatIfVo2.push({ vo2max: vo2max + d, pmlss: p }); }
    const sensVla = (() => { const p1 = solveMLSS({ bw, vo2max, comp, vlamax: a.vlamax - 0.1 }); return p1 && pmlss ? p1 - pmlss : null; })();
    const sensVo2 = (() => { const p1 = solveMLSS({ bw, vo2max: vo2max + 1, comp, vlamax: a.vlamax }); return p1 && pmlss ? p1 - pmlss : null; })();

    const peak = sprint && sprint.peak ? sprint.peak : null;
    const zones = pmlss && lt1 ? zonesFrom(lt1, pmlss, pma, peak) : null;

    return {
      bw, comp, cp, pma, vo2max, sprint, sprintRes, vlamax: a.vlamax, vlamaxEstimated: !!sprintRes,
      pmlss, lt1, sv1, sv2, ratioCpMlss: ratio, agreement,
      pctMlss: pmlss ? (pmlss * C.ks4 / bw + C.vo2rest) / vo2max : null,
      laLT1: lt1Res ? lt1Res.la : null, laBase: lt1Res ? lt1Res.base : null,
      choMLSS: ssMLSS ? ssMLSS.choGh : null, choLT1: ssLT1 ? ssLT1.choGh : null,
      fatmax, curve, whatIfVla, whatIfVo2, sensVla, sensVo2, zones, notes,
      p1min: powerAt(cp, 60), p20min: powerAt(cp, 1200), p60min: powerAt(cp, 3600)
    };
  }

  // Zones d'entraînement ancrées sur les seuils
  function zonesFrom(lt1, lt2, pma, peak) {
    const split = peak ? Math.max(pma * 1.6, peak * 0.6) : pma * 1.8;
    const z = [
      { n: 1, name: 'Récupération', lo: 0, hi: 0.80 * lt1, desc: 'Très facile, conversation fluide' },
      { n: 2, name: 'Endurance fondamentale', lo: 0.80 * lt1, hi: lt1, desc: 'Sous SL1, oxydation des graisses maximale' },
      { n: 3, name: 'Tempo', lo: lt1, hi: lt1 + 0.6 * (lt2 - lt1), desc: 'Entre SL1 et SL2, lactate stable mais élevé' },
      { n: 4, name: 'Seuil', lo: lt1 + 0.6 * (lt2 - lt1), hi: 1.03 * lt2, desc: 'Autour de SL2 (MLSS), 8 à 30 min par bloc' },
      { n: 5, name: 'PMA · VO2max', lo: 1.03 * lt2, hi: pma * 1.2, desc: 'Continu 3 à 6 min jusqu\'à la PMA ; intermittent court (30/30, 40/20) jusqu\'à 120 % de PMA' },
      { n: 6, name: 'Anaérobie lactique', lo: pma * 1.2, hi: split, desc: 'Efforts de 30 s à 1 min 30, récupération longue' },
      { n: 7, name: 'Sprint', lo: split, hi: peak || null, desc: 'Sprints maximaux de 8 à 30 s, récupération complète' }
    ];
    return z;
  }


  // Profil métabolique complet à partir de (poids, VO2max, VLamax, masse grasse) : sert au simulateur.
  function profileFrom(bw, vo2max, vlamax, fatPct) {
    const comp = bodyComp(fatPct);
    const a = { bw, vo2max, vlamax, comp };
    const pma = pmaFromVO2max(vo2max, bw);
    const sl2 = solveMLSS(a);
    if (!sl2) return { bw, vo2max, vlamax, pma, sl2: null };
    const l1 = solveLT1(a, sl2);
    const sl1 = l1 ? l1.P : null;
    let fatmax = null, best = -1;
    for (let P = 40; P < sl2; P += 2) { const s = steadyState(P, a); if (s && s.fatGh > best) { best = s.fatGh; fatmax = { P, fatGh: s.fatGh, pct: s.pctVo2max }; } }
    const s2 = steadyState(sl2 * 0.97, a), s1 = sl1 ? steadyState(sl1, a) : null;
    const curve = [];
    for (let P = 40; P <= sl2; P += Math.max(2, Math.round(sl2 / 70))) { const s = steadyState(P, a); if (s) curve.push({ P, la: Math.min(s.la, 12), choGh: s.choGh, fatGh: s.fatGh }); }
    return { bw, vo2max, vlamax, comp, pma, sl2, sl1, pctSl2: (sl2 * C.ks4 / bw + C.vo2rest) / vo2max,
      fatmax, choSl2: s2 ? s2.choGh : null, choSl1: s1 ? s1.choGh : null, curve };
  }

  // W'bal (Skiba, forme différentielle) : réserve anaérobie au fil d'une séance.
  // steps : [{d: s, p: W}] ; retourne le minimum de réserve (fraction de W') et la trace.
  function wbal(steps, cp, wprime) {
    let bal = wprime, min = wprime; const trace = []; let t = 0;
    for (const st of steps) {
      for (let i = 0; i < st.d; i++) {
        if (st.p > cp) bal -= (st.p - cp);
        else bal += (cp - st.p) * (wprime - bal) / wprime;
        if (bal < min) min = bal;
        if (t % 10 === 0) trace.push({ t, bal: bal / wprime, p: st.p });
        t++;
      }
    }
    return { minFrac: min / wprime, trace, duration: t };
  }

  // Charge d'une séance : puissance normalisée approchée, intensité (réf. SL2) et score de charge
  function load(steps, ref) {
    const xs = []; for (const st of steps) for (let i = 0; i < st.d; i++) xs.push(st.p);
    if (!xs.length) return { np: 0, if: 0, tss: 0, kj: 0, duration: 0 };
    let sum = 0, acc = 0, n = 0, kj = 0;
    for (let i = 0; i < xs.length; i++) {
      sum += xs[i]; if (i >= 30) sum -= xs[i - 30];
      const m = sum / Math.min(i + 1, 30);
      acc += Math.pow(m, 4); n++; kj += xs[i] / 1000;
    }
    const np = Math.pow(acc / n, 0.25), f = np / ref;
    return { np, if: f, tss: xs.length / 3600 * f * f * 100, kj, duration: xs.length };
  }

  // Fourchettes de VLamax visées selon la discipline (pratique de terrain, INSCYD et coachs)
  const DISCIPLINES = [
    { id: 'ultra', name: 'Ultra-distance, triathlon longue distance', lo: 0.20, hi: 0.35 },
    { id: 'grimpeur', name: 'Grimpeur, contre-la-montre, Gran Fondo', lo: 0.30, hi: 0.45 },
    { id: 'rouleur', name: 'Rouleur polyvalent, courses en ligne, cyclosport', lo: 0.40, hi: 0.60 },
    { id: 'puncheur', name: 'Puncheur, classiques, cyclo-cross, XCO', lo: 0.50, hi: 0.70 },
    { id: 'sprinteur', name: 'Critérium, sprinteur route', lo: 0.60, hi: 0.85 },
    { id: 'piste', name: 'Piste sprint, BMX', lo: 0.90, hi: 1.40 }
  ];

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

  const Model = { C, bodyComp, cpModel, powerAt, vo2maxFromPMA, pmaFromVO2max, vlamaxFromSprint, steadyState, solveMLSS, solveLT1, powerAtLactate, analyze, zonesFrom, profileFrom, wbal, load, DISCIPLINES };
  if (typeof module !== 'undefined' && module.exports) module.exports = Model;
  root.Model = Model;
})(typeof window !== 'undefined' ? window : globalThis);
