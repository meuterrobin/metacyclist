/* Tout ce qu'on voit sans être connecté : page d'accueil, exemple de rapport, connexion, inscription,
   écran « confirme ton e-mail », consentement, pages légales. */
(function () {
  'use strict';
  const MC = window.MC, { S, $, fmt, esc, toast, err, today } = MC;
  const L = window.LEGAL, CFG = window.MC_CONFIG;
  const app = document.getElementById('app');
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
  const logo = '<div class="logo"><i></i><span>Meta<b>Cyclist</b></span></div>';
  const legalLinks = () => `<button class="link" data-legal="confidentialite">Confidentialité</button><button class="link" data-legal="conditions">Conditions</button><button class="link" data-legal="mentions">Mentions légales</button>`;
  const invite = () => ls.get('mc-invite');

  // ---------- pages légales (dans la feuille) ----------
  function showLegal(key) {
    const p = L.pages[key]; if (!p) return;
    $('sheetBody').innerHTML = `<div class="row between"><h2>${esc(p.title)}</h2><button class="btn sm ghost" id="shClose">Fermer</button></div><div class="legal">${p.html()}</div>`;
    const sh = $('sheet'); if (!sh.open) sh.showModal(); sh.scrollTop = 0;
    $('shClose').addEventListener('click', () => sh.close());
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-legal]'); if (b) { e.preventDefault(); showLegal(b.dataset.legal); } });

  // ---------- exemple : athlète fictif, mêmes calculs que pour un vrai test ----------
  function demoData() {
    const day = n => window.Engine.addDays(today(), n);
    const me = { id: 'demo', email: 'exemple', first_name: 'Alex', last_name: 'Exemple', role: 'athlete', sex: 'M', birth_year: 1991, height_cm: 180, weight_kg: 72.4, discipline: 'rouleur', plan: 'coached', credits: 0 };
    const mk = (id, date, w, e, notes) => { const t = { id, athlete_id: 'demo', test_date: date, weight_kg: w, fat_pct: null, fat_method: 'none', notes, location: 'route', efforts: e }; t.summary = MC.summary(MC.analyzeTest(t)); return t; };
    const tests = [
      mk('d1', day(-62), 73.1, { s1: { p: 742, peak: 1015, hr: 151, talac: 4.5 }, s2: { p: 731, peak: 990, hr: 150, talac: 5 }, p3: { p: 372, hr: 177 }, p6: { p: 329, hr: 179 }, p12: { p: 300, hr: 178 } }, 'Côte de référence, 12 °C, vent faible'),
      mk('d2', day(-6), 72.4, { s1: { p: 761, peak: 1069, hr: 152, talac: 4 }, s2: { p: 752, peak: 1040, hr: 150, talac: 5 }, p3: { p: 390, hr: 178 }, p6: { p: 345, hr: 179 }, p12: { p: 314, hr: 178 } }, 'Même côte, 10 °C')
    ];
    const races = [{ id: 'dr1', athlete_id: 'demo', name: 'Cyclosportive de printemps', race_date: day(96), priority: 'A', kind: 'Cyclosportive', distance_km: 140, elevation_m: 2400 }];
    return { me, tests, races };
  }
  function startDemo() {
    const d = demoData();
    S.demo = true; S.me = d.me; S.subject = d.me; S.tests = d.tests; S.races = d.races; S.lab = null;
    MC.shell();
    if (!MC.DEMO_ROUTES.includes((location.hash || '').slice(1))) { history.replaceState(null, '', '#resultats'); }
    MC.route();
  }
  function stopDemo() { if (!S.demo) return; S.demo = false; S.me = null; S.subject = null; S.tests = []; S.races = []; S.lab = null; const sh = $('sheet'); if (sh.open) sh.close(); }

  // ---------- page d'accueil ----------
  function renderLanding() {
    const d = demoData(), t = d.tests[1], r = MC.analyzeTest(t), inv = invite();
    const feat = (c, h, p) => `<div class="feat c-${c}"><h3>${h}</h3><p>${p}</p></div>`;
    const faq = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`;
    const pay = CFG.payLink;
    app.innerHTML = `<div class="lp">
      <header class="lp-top">${logo}<nav><a href="#exemple">Exemple</a><a href="#connexion">Se connecter</a><a class="btn primary sm" href="#inscription">Créer mon compte</a></nav></header>
      <section class="hero">
        <div class="hero-txt">
          <div class="eyebrow">Test de terrain · capteur de puissance</div>
          <h1>Ton profil métabolique, sans labo.</h1>
          <p class="lead">Deux séances sur ta route habituelle, tes fichiers de puissance, et tu sais ce qui limite ta performance : VLamax, VO2max, seuils, FatMax, zones.</p>
          ${inv ? '<div class="note ok">Tu arrives avec le lien de ton coach : crée ton compte, ton accès coaché s\'active tout seul.</div>' : ''}
          <div class="row"><a class="btn primary big" href="#inscription">${inv ? 'Créer mon compte coaché' : 'Créer mon compte'}</a><a class="btn big" href="#exemple">Voir un exemple complet</a></div>
          <p class="tiny">Pas de prise de sang, pas de masque. Un capteur de puissance et un compteur suffisent.</p>
        </div>
        <div class="hero-demo"><div class="card"><header><h3>Exemple de résultat</h3><span class="pill warn">données fictives</span></header>${MC.tiles(r)}<p class="tiny">Touche une valeur : chaque chiffre est expliqué, avec les études qui vont avec.</p></div></div>
      </section>
      ${CFG.demoVideo ? `<section class="lp-sec"><div class="video"><iframe src="${esc(CFG.demoVideo)}" title="Démonstration de MetaCyclist" loading="lazy" allowfullscreen></iframe></div></section>` : ''}
      <section class="lp-sec"><div class="eyebrow">Ce que tu obtiens</div><h2>Un rapport complet, à tes watts</h2>
        <div class="feats">
          ${feat('gly', 'VLamax', 'Ta puissance glycolytique. Plutôt diesel ou plutôt explosif, et est-ce adapté à ta discipline ?')}
          ${feat('aero', 'VO2max et PMA', 'La taille de ton moteur aérobie, en ml/kg/min et en watts.')}
          ${feat('la', 'SL1 et SL2', "Tes deux seuils : où finit l'endurance, où commence le rouge.")}
          ${feat('fat', 'FatMax et glucides', 'Où tu brûles le plus de graisses, et ce que tu consommes au seuil pour régler ton ravitaillement.')}
          ${feat('ink', '7 zones', 'Des zones ancrées sur tes seuils, prêtes à entrer dans ton compteur.')}
          ${feat('gly', 'MetaLab', 'Le simulateur : bouge ta VLamax, ta VO2max ou ton poids, et regarde ce que ça change.')}
          ${feat('aero', 'Rapport PDF', 'Tout ton profil sur une page, à garder ou à montrer à ton coach.')}
          ${feat('la', 'Suivi', 'Refais le test toutes les 6 à 8 semaines : tes courbes de progression se tracent seules.')}
        </div></section>
      <section class="lp-sec"><div class="eyebrow">Comment ça marche</div><h2>Trois étapes, zéro rendez-vous</h2>
        <ol class="steps how3">
          <li><div><span class="t">Tu roules</span><div class="small muted">Séance 1 : deux sprints de 20 s et 12 minutes à fond. Séance 2, dans les 48 heures : 3 minutes et 6 minutes à fond. Sur ta côte habituelle, sur le plat ou sur home trainer.</div></div></li>
          <li><div><span class="t">Tu déposes tes deux fichiers</span><div class="small muted">Les efforts sont repérés tout seuls dans tes fichiers .fit. Ils sont lus dans ton navigateur et ne quittent pas ton appareil.</div></div></li>
          <li><div><span class="t">Tu lis ton profil</span><div class="small muted">Chaque valeur est expliquée : ce qu'elle veut dire, ce que disent les études, quels types de séances la font bouger.</div></div></li>
        </ol></section>
      <section class="lp-sec lab-teaser"><div><div class="eyebrow">MetaLab</div><h2>Et si ta VLamax baissait de 0,10 ?</h2>
          <p class="lead">Dans l'exemple en haut de page, ça vaut <strong>+${fmt(r.sensVla)} W</strong> au seuil. Un point de VO2max en plus : <strong>+${fmt(r.sensVo2)} W</strong>. Le MetaLab fait ce calcul sur ton profil à toi, et te dit quels types de séances vont dans ce sens.</p>
          <div class="row"><a class="btn" href="#exemple">Essayer sur l'exemple</a></div></div></section>
      <section class="lp-sec"><div class="eyebrow">Sans promesse en l'air</div><h2>Ce que c'est, ce que ce n'est pas</h2>
        <div class="grid">
          <div class="card"><h3>C'est</h3><ul class="notes"><li>Un outil de suivi de terrain, simple à refaire dans les mêmes conditions.</li><li>Le modèle métabolique de Mader, utilisé en physiologie du sport depuis les années 1980, appliqué à tes fichiers de puissance.</li><li>Une double vérification : le seuil du modèle est toujours confronté à ta puissance critique, mesurée directement sur tes efforts.</li></ul></div>
          <div class="card"><h3>Ce n'est pas</h3><ul class="notes"><li>Un test de laboratoire. Pas de lactate mesuré, pas d'analyse des gaz : les valeurs sont des estimations.</li><li>Un avis médical. Le protocole demande des efforts maximaux : il s'adresse à des cyclistes en bonne santé.</li></ul>
            <p class="tiny">Repère : quand VO2max et VLamax sont mesurées en laboratoire, le seuil calculé par ce modèle suit le seuil mesuré avec une corrélation de 0,92 et un écart moyen de 12 W (<a href="${window.REFS.hauser2014.u}" target="_blank" rel="noopener">Hauser et al., 2014</a>).</p></div>
        </div></section>
      ${pay ? `<section class="lp-sec"><div class="eyebrow">Tarif</div><h2>Simple</h2><div class="grid">
          <div class="card"><h3>Test à l'unité</h3><div class="price">${CFG.price} €</div><ul class="notes"><li>Rapport complet et zones</li><li>MetaLab et explications</li><li>Rapport PDF</li><li>14 jours pour déposer et corriger tes fichiers</li></ul><a class="btn primary" href="#inscription">Créer mon compte</a></div>
          <div class="card"><h3>Coaché par ${esc((CFG.legal && CFG.legal.name || 'Robin Meuter').split(' ')[0])}</h3><div class="price">Inclus</div><ul class="notes"><li>Tests illimités</li><li>Ton coach voit tes résultats et construit tes séances dessus</li></ul><p class="tiny">Utilise le lien d'invitation qu'il t'a envoyé.</p></div></div></section>` : ''}
      <section class="lp-sec"><div class="eyebrow">Questions fréquentes</div><h2>Avant de te lancer</h2><div class="faq">
        ${faq('De quoi ai-je besoin ?', "D'un vélo avec capteur de puissance (ou d'un home trainer qui mesure la puissance) et d'un compteur qui enregistre à la seconde. Rien d'autre.")}
        ${faq('Combien de temps ça prend ?', "Deux séances d'environ 1 h 20, à 48 heures d'écart au plus, avec un jour de repos entre les deux. Le dépôt des fichiers prend deux minutes.")}
        ${faq('Je peux le faire sur home trainer ?', "Oui, avec le même protocole. Tes zones seront alors justes pour le home trainer. Garde la même condition d'un test à l'autre.")}
        ${faq("C'est fiable ?", "C'est une estimation, faite pour suivre ta progression avec toujours le même protocole. L'outil vérifie lui-même la cohérence de ton test et te le dit quand un effort n'était pas à fond. Pour une mesure absolue, il faut un laboratoire.")}
        ${faq('Que deviennent mes données ?', "Elles servent à calculer ton profil, rien d'autre. Pas de publicité, pas de revente. Tu peux tout télécharger ou tout supprimer depuis ton profil.")}
        ${faq('Je suis coaché par Robin', "Utilise le lien d'invitation qu'il t'a envoyé : ton accès est inclus et il verra tes résultats.")}
      </div><div class="row cta-end"><a class="btn primary big" href="#inscription">Créer mon compte</a><a class="btn big" href="#exemple">Voir un exemple complet</a></div></section>
      <footer class="lp-foot">${logo}<div class="row">${legalLinks()}</div></footer>
    </div>`;
    MC.bindTiles(app, r);
    window.scrollTo(0, 0);
  }

  // ---------- connexion, inscription, mot de passe ----------
  const pending = () => { try { const p = JSON.parse(ls.get('mc-pending') || 'null'); return p && p.email && Date.now() - p.t < 3 * 86400000 ? p : null; } catch (e) { return null; } };
  const linkErrorText = c => c === 'otp_expired' ? "Ce lien a expiré ou a déjà été utilisé. Si ton compte est déjà confirmé, connecte-toi simplement. Sinon, connecte-toi quand même : un nouveau lien te sera proposé." : "Le lien n'a pas pu être validé. Connecte-toi, ou demande un nouveau lien.";
  function authError(e) {
    const code = e && e.code, msg = (e && e.message) || '';
    if (code === 'over_email_send_rate_limit' || /email rate limit/i.test(msg)) return "Trop d'e-mails envoyés pour l'instant : le service d'envoi est limité. Réessaie dans une heure.";
    if (/security purposes/i.test(msg)) return 'Patiente une minute avant de redemander un e-mail.';
    return MC.translate(msg);
  }

  function renderAuth(mode, opt) {
    opt = opt || {}; mode = S.recovery ? 'new' : (mode || 'in');
    const inv = invite(), pre = esc(opt.email || '');
    const le = S.linkError; S.linkError = null;
    let box;
    if (mode === 'new') box = `<h2>Nouveau mot de passe</h2><form id="fNew" class="stack"><div class="field"><label for="npw">Choisis un nouveau mot de passe</label><input id="npw" type="password" autocomplete="new-password" minlength="8" required><span class="unit">8 caractères minimum</span></div><button class="btn primary">Enregistrer</button></form>`;
    else if (mode === 'forgot') box = `<h2>Mot de passe oublié</h2><p class="muted small">Indique ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p><form id="fForgot" class="stack"><div class="field"><label for="fe">E-mail</label><input id="fe" type="email" autocomplete="email" value="${pre}" required></div><button class="btn primary">Envoyer le lien</button><a class="btn ghost" href="#connexion">Retour</a></form>`;
    else box = `<div class="seg"><a href="#connexion" class="${mode === 'in' ? 'on' : ''}">Connexion</a><a href="#inscription" class="${mode === 'up' ? 'on' : ''}">Créer mon compte</a></div>
      ${le ? `<div class="note warn">${esc(linkErrorText(le))}</div>` : ''}
      ${mode === 'up' && inv ? '<div class="note ok">Lien de ton coach détecté : ton accès coaché s\'active à la création du compte.</div>' : ''}
      <form id="fAuth" class="stack">
        ${mode === 'up' ? `<div class="form two"><div class="field"><label for="afn">Prénom</label><input id="afn" autocomplete="given-name" required></div><div class="field"><label for="aln">Nom</label><input id="aln" autocomplete="family-name" required></div></div>` : ''}
        <div class="field"><label for="aem">E-mail</label><input id="aem" type="email" autocomplete="email" value="${pre}" required></div>
        <div class="field"><label for="apw">Mot de passe</label><input id="apw" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" minlength="8" required>${mode === 'up' ? '<span class="unit">8 caractères minimum</span>' : ''}</div>
        ${mode === 'up' ? `<label class="check"><input type="checkbox" id="c1" required><span>J'ai lu et j'accepte les <button type="button" class="link" data-legal="conditions">conditions d'utilisation</button> et la <button type="button" class="link" data-legal="confidentialite">politique de confidentialité</button>. J'ai 16 ans ou plus.</span></label>
        <label class="check"><input type="checkbox" id="c2" required><span>${esc(L.consentHealth)}</span></label>` : ''}
        <button class="btn primary">${mode === 'up' ? 'Créer mon compte' : 'Me connecter'}</button>
        ${mode === 'in' ? '<a class="btn ghost sm" href="#oubli">Mot de passe oublié ?</a>' : '<p class="tiny">Tu recevras un e-mail pour confirmer ton adresse. Tes données restent les tiennes : export et suppression en un clic depuis ton profil.</p>'}
      </form>`;
    app.innerHTML = `<div class="auth">
      <section class="pitch"><a href="#decouvrir" class="plain">${logo}</a>
        <h1>Ton moteur, mesuré sur la route.</h1>
        <p class="lead">Deux tests de terrain, tes fichiers de puissance, et tu sais où tu en es : VLamax, VO2max, seuils, FatMax, zones.</p>
        <ul><li>Un protocole clair, à refaire toutes les 6 à 8 semaines</li><li>Chaque valeur expliquée, études à l'appui</li><li>Un simulateur pour voir ce que changerait chaque progrès</li></ul>
        <div class="row"><a class="btn sm" href="#exemple">Voir un exemple de rapport</a><a class="btn sm ghost" href="#decouvrir">Découvrir MetaCyclist</a></div></section>
      <section class="box">${box}<div class="row legalrow">${legalLinks()}</div></section></div>`;
    const fa = $('fAuth');
    if (fa) fa.addEventListener('submit', async ev => {
      ev.preventDefault(); const btn = fa.querySelector('button.primary'); btn.disabled = true;
      const email = $('aem').value.trim().toLowerCase(), password = $('apw').value;
      try {
        if (mode === 'up') {
          const meta = { first_name: $('afn').value.trim(), last_name: $('aln').value.trim(), consent_version: L.version, health_consent: true };
          if (inv) meta.invite = inv;
          const { data, error } = await S.sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: MC.redirectUrl() } });
          if (error) throw error;
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) { toast('Un compte existe déjà avec cette adresse : connecte-toi'); renderAuth('in', { email }); return; }
          if (!data.session) { ls.set('mc-pending', JSON.stringify({ email, t: Date.now() })); location.hash = '#confirmation'; }
        } else {
          const { error } = await S.sb.auth.signInWithPassword({ email, password });
          if (error) {
            if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message || '')) { ls.set('mc-pending', JSON.stringify({ email, t: Date.now() })); location.hash = '#confirmation'; return; }
            throw error;
          }
        }
      } catch (e) { console.warn('auth', e && (e.code || e.message)); toast(authError(e)); } finally { btn.disabled = false; }
    });
    const ff = $('fForgot');
    if (ff) ff.addEventListener('submit', async ev => { ev.preventDefault(); try { const { error } = await S.sb.auth.resetPasswordForEmail($('fe').value.trim(), { redirectTo: MC.redirectUrl() }); if (error) throw error; toast('Si un compte existe avec cet e-mail, le lien vient de partir'); location.hash = '#connexion'; } catch (e) { toast(authError(e)); } });
    const fn = $('fNew');
    if (fn) fn.addEventListener('submit', async ev => { ev.preventDefault(); try { const { error } = await S.sb.auth.updateUser({ password: $('npw').value }); if (error) throw error; S.recovery = false; toast('Mot de passe enregistré'); await MC.enter(); } catch (e) { toast(authError(e)); } });
    window.scrollTo(0, 0);
  }

  // ---------- après l'inscription : direction la boîte mail ----------
  const MAILBOX = [[/^(gmail|googlemail)\./, 'Gmail', 'https://mail.google.com/'], [/^(outlook|hotmail|live|msn)\./, 'Outlook', 'https://outlook.live.com/mail/'], [/^(icloud|me|mac)\./, 'iCloud Mail', 'https://www.icloud.com/mail'], [/^(yahoo|ymail)\./, 'Yahoo Mail', 'https://mail.yahoo.com/'], [/^(proton|protonmail|pm)\./, 'Proton Mail', 'https://mail.proton.me/']];
  let cool = null;
  function renderCheckEmail() {
    const p = pending(); if (!p) return renderAuth('in');
    const dom = (p.email.split('@')[1] || '').toLowerCase(), mb = MAILBOX.find(m => m[0].test(dom)), m = CFG.mail || {};
    app.innerHTML = `<div class="center"><div class="card confirm">
      <a href="#decouvrir" class="plain">${logo}</a>
      <div class="mailico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></div>
      <h1>Confirme ton adresse e-mail</h1>
      <p class="lead">Un e-mail vient de partir à <strong>${esc(p.email)}</strong>. Ouvre-le et clique sur le lien : ton compte s'active et tu arrives directement dans MetaCyclist.</p>
      ${mb ? `<a class="btn primary big" href="${mb[2]}" target="_blank" rel="noopener">Ouvrir ${mb[1]}</a>` : ''}
      <ol class="steps"><li><div><span class="t">Ouvre ta boîte mail</span><div class="small muted">${m.from ? `Expéditeur : « ${esc(m.from)} ». ` : ''}${m.subject ? `Objet : « ${esc(m.subject)} ».` : ''}</div></div></li>
        <li><div><span class="t">Clique sur ${m.button ? `le bouton « ${esc(m.button)} »` : 'le lien de confirmation'}</span><div class="small muted">L'e-mail arrive en général en moins d'une minute. Regarde aussi dans les courriers indésirables.</div></div></li>
        <li><div><span class="t">C'est tout</span><div class="small muted">Tu es connecté automatiquement. Si le lien s'ouvre sur un autre appareil, reviens ici et connecte-toi.</div></div></li></ol>
      <div class="row"><button class="btn" id="resend">Renvoyer l'e-mail</button><a class="btn" href="#connexion" id="ceDone">J'ai confirmé, me connecter</a><button class="btn ghost" id="ceFix">Corriger l'adresse</button></div>
      <p class="small muted" id="ceMsg" role="status"></p>
    </div></div>`;
    const rb = $('resend');
    const tick = until => { clearInterval(cool); const f = () => { if (!document.body.contains(rb)) return clearInterval(cool); const s = Math.ceil((until - Date.now()) / 1000); if (s <= 0) { clearInterval(cool); rb.disabled = false; rb.textContent = "Renvoyer l'e-mail"; } else { rb.disabled = true; rb.textContent = `Renvoyer dans ${s} s`; } }; f(); cool = setInterval(f, 1000); };
    if (Date.now() - p.t < 60000) tick(p.t + 60000);
    rb.addEventListener('click', async () => {
      rb.disabled = true;
      const { error } = await S.sb.auth.resend({ type: 'signup', email: p.email, options: { emailRedirectTo: MC.redirectUrl() } });
      if (error) { $('ceMsg').textContent = authError(error); rb.disabled = false; return; }
      $('ceMsg').textContent = 'E-mail renvoyé. Seul le lien le plus récent fonctionne.'; ls.set('mc-pending', JSON.stringify({ email: p.email, t: Date.now() })); tick(Date.now() + 60000);
    });
    $('ceFix').addEventListener('click', () => { ls.del('mc-pending'); location.hash = '#inscription'; });
    $('ceDone').addEventListener('click', ev => { ev.preventDefault(); if (location.hash === '#connexion') renderAuth('in', { email: p.email }); else { S.prefill = p.email; location.hash = '#connexion'; } });
    window.scrollTo(0, 0);
  }

  // ---------- consentement (comptes créés avant, ou nouvelle version des textes) ----------
  function renderConsent() {
    app.innerHTML = `<div class="center"><div class="card confirm">${logo}
      <h1>Avant de continuer</h1>
      <p class="lead">MetaCyclist enregistre ton profil, tes tests et tes courses pour calculer ton profil métabolique. Une partie de ces données concerne ta santé : il faut ton accord explicite.</p>
      <form id="fCons" class="stack">
        <label class="check"><input type="checkbox" id="c1" required><span>J'ai lu et j'accepte les <button type="button" class="link" data-legal="conditions">conditions d'utilisation</button> et la <button type="button" class="link" data-legal="confidentialite">politique de confidentialité</button>. J'ai 16 ans ou plus.</span></label>
        <label class="check"><input type="checkbox" id="c2" required><span>${esc(L.consentHealth)}</span></label>
        <div class="row"><button class="btn primary">Continuer</button><button type="button" class="btn ghost" id="cOut">Me déconnecter</button></div>
      </form><p class="tiny">Tu peux retirer ton accord à tout moment en supprimant ton compte depuis ton profil.</p></div></div>`;
    $('cOut').addEventListener('click', () => S.sb.auth.signOut());
    $('fCons').addEventListener('submit', async ev => {
      ev.preventDefault(); const now = new Date().toISOString();
      const { error } = await S.sb.from('profiles').update({ consent_version: L.version, consent_at: now, health_consent_at: now }).eq('id', S.session.user.id);
      if (error) return err(error);
      MC.enter();
    });
  }

  // ---------- aiguillage du visiteur ----------
  function publicRoute(v) {
    if (v == null) v = (location.hash || '').slice(1);
    if (S.recovery) return renderAuth('new');
    if (v === 'connexion') { const e = S.prefill; S.prefill = null; return renderAuth('in', { email: e }); }
    if (v === 'inscription') return renderAuth('up');
    if (v === 'oubli') return renderAuth('forgot');
    if (v === 'decouvrir') return renderLanding();
    if (v === 'confirmation' || (!v && pending())) return renderCheckEmail();
    if (S.linkError) return renderAuth('in');
    if (!v && invite()) return renderAuth('up');
    if (!v && ls.get('mc-known')) return renderAuth('in');
    renderLanding();
  }

  Object.assign(MC, { showLegal, startDemo, stopDemo, renderLanding, renderAuth, renderCheckEmail, renderConsent, publicRoute, ls });
})();
