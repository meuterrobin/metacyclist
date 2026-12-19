/* Textes légaux. La version est enregistrée avec le consentement de chaque athlète :
   si le fond change, on change la version et chacun revoit le texte à sa prochaine connexion. */
(function () {
  'use strict';
  const VERSION = '2026-12-19';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cfg = () => (window.MC_CONFIG && window.MC_CONFIG.legal) || {};
  const who = () => esc(cfg().name || 'Robin Meuter');
  const mail = () => cfg().email ? `<a href="mailto:${esc(cfg().email)}">${esc(cfg().email)}</a>` : null;
  const contact = () => mail() ? `écris à ${mail()}` : "passe par ton profil (export et suppression s'y font en un clic) ou adresse-toi directement à ton coach";
  const identity = () => [who(), cfg().company ? esc(cfg().company) : '', cfg().address ? esc(cfg().address) : '', mail() ? 'Contact : ' + mail() : ''].filter(Boolean).join(' · ');
  const paying = () => !!(window.MC_CONFIG && window.MC_CONFIG.payLink);
  const fr = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

  const confidentialite = () => `
    <p class="tiny">Version du ${fr(VERSION)}</p>
    <div class="note ok"><strong>En bref.</strong> MetaCyclist enregistre ton profil, tes tests et tes courses pour calculer ton profil métabolique et, si tu es coaché, le montrer à ton coach. Tes fichiers .fit ne quittent pas ton appareil. Pas de publicité, pas de revente, pas de mesure d'audience. Tu peux télécharger tes données ou supprimer ton compte à tout moment depuis ton profil.</div>
    <h3>1. Qui est responsable de tes données</h3>
    <p>${identity()}, éditeur du site et coach, est le responsable du traitement.</p>
    <h3>2. Quelles données</h3>
    <ul>
      <li><strong>Compte</strong> : prénom, nom, adresse e-mail, mot de passe (enregistré sous une forme hachée : personne ne peut le lire, pas même le coach).</li>
      <li><strong>Profil sportif</strong> : sexe, année de naissance, taille, poids, discipline visée.</li>
      <li><strong>Tests</strong> : date, lieu (route ou home trainer), poids du jour, masse grasse si tu l'indiques, puissance moyenne et pic de chaque effort, fréquence cardiaque moyenne des efforts, tes notes.</li>
      <li><strong>Résultats calculés</strong> : VLamax, VO2max estimée, PMA, seuils, FatMax, zones.</li>
      <li><strong>Courses</strong> : nom, date, priorité, distance, dénivelé.</li>
      <li><strong>Si tu es coaché</strong> : le plan et les séances préparés par ton coach.</li>
      <li><strong>Données techniques</strong> : date de connexion et adresse IP, enregistrées par les hébergeurs pour la sécurité.</li>
      <li><strong>Paiement</strong>, si tu achètes un test : il est traité par Stripe. MetaCyclist ne voit ni n'enregistre ton numéro de carte.</li>
    </ul>
    <p>Tes fichiers .fit sont lus dans ton navigateur et ne sont jamais envoyés : seules les valeurs des efforts retenus sont enregistrées.</p>
    <h3>3. Données de santé</h3>
    <p>Ton poids, ta masse grasse, ta fréquence cardiaque et les indicateurs physiologiques calculés sont des données qui concernent ta santé. Elles ne sont traitées qu'avec ton accord explicite, donné à la création du compte. Tu peux le retirer à tout moment en supprimant ton compte : toutes tes données sont alors effacées.</p>
    <h3>4. Pourquoi, et sur quelle base</h3>
    <ul>
      <li>Calculer et afficher ton profil, garder ton historique, et le rendre visible à ton coach si tu es coaché : exécution du service que tu demandes (article 6.1.b du RGPD), et ton consentement explicite pour les données de santé (article 9.2.a).</li>
      <li>Sécurité du service et prévention des abus : intérêt légitime (article 6.1.f).</li>
      <li>Facturation, si tu achètes un test : obligation légale (article 6.1.c).</li>
    </ul>
    <h3>5. Qui y a accès</h3>
    <ul>
      <li><strong>Toi</strong>, et toi seul parmi les athlètes : chaque compte est cloisonné.</li>
      <li><strong>${who()}</strong>, coach et administrateur du site, qui peut voir les données de tous les comptes pour assurer le suivi et le support.</li>
      <li><strong>Les prestataires techniques</strong> : Supabase (base de données et connexion, serveurs à Francfort, dans l'Union européenne), GitHub Pages (hébergement des pages, qui reçoit ton adresse IP comme tout site web), Stripe (paiement, si tu achètes un test).</li>
      <li><strong>Un assistant d'intelligence artificielle</strong> (Claude, de la société Anthropic) que le coach utilise pour administrer le site et préparer les séances. Il peut lire des données de la base à cette occasion.</li>
      <li><strong>Intervals.icu</strong>, si tu es coaché et que tu y as relié ton compte : ton coach y dépose tes séances, avec des puissances calculées à partir de tes tests.</li>
    </ul>
    <p>Tes données ne sont ni vendues, ni louées, ni utilisées pour de la publicité.</p>
    <h3>6. Hors de l'Union européenne</h3>
    <p>La base de données est hébergée dans l'Union européenne. GitHub, Stripe et Anthropic sont établis aux États-Unis et peuvent y traiter les données décrites ci-dessus, dans le cadre des garanties prévues par le RGPD lorsque le prestataire les propose (clauses contractuelles types, cadre de protection des données entre l'Union européenne et les États-Unis).</p>
    <h3>7. Combien de temps</h3>
    <p>Tes données sont conservées tant que ton compte existe. Si tu le supprimes, elles sont effacées aussitôt de la base, et des sauvegardes techniques sous 30 jours au plus. Un compte resté sans connexion pendant 3 ans est supprimé. Les pièces comptables liées à un paiement sont gardées le temps imposé par la loi.</p>
    <h3>8. Tes droits</h3>
    <p>Tu peux à tout moment consulter et corriger tes données (page Profil), en obtenir une copie (bouton « Télécharger mes données »), les effacer (bouton « Supprimer mon compte », ou test par test), t'opposer à un traitement, en demander la limitation et retirer ton consentement. Pour toute demande, ${contact()}. Tu peux aussi saisir l'autorité de protection des données de ton pays : en Belgique l'Autorité de protection des données, en France la CNIL.</p>
    <h3>9. Sécurité</h3>
    <p>Connexion chiffrée, mots de passe hachés, cloisonnement des comptes dans la base elle-même, accès administrateur réservé au coach.</p>
    <h3>10. Cookies</h3>
    <p>Aucun cookie publicitaire, aucun outil de mesure d'audience. Le site garde seulement, dans ton navigateur, ce qu'il faut pour te laisser connecté. Les polices et les scripts sont servis par le site lui-même, sans appel à des services tiers.</p>
    <h3>11. Âge</h3>
    <p>Le service s'adresse aux personnes de 16 ans et plus.</p>
    <h3>12. Évolutions</h3>
    <p>Si cette politique change sur le fond, elle t'est présentée de nouveau à ta connexion suivante.</p>`;

  const conditions = () => `
    <p class="tiny">Version du ${fr(VERSION)}</p>
    <h3>1. Le service</h3>
    <p>MetaCyclist calcule un profil métabolique de cycliste (VLamax, VO2max estimée, PMA, seuils, FatMax, zones) à partir de tests de terrain réalisés avec un capteur de puissance. Il propose aussi un simulateur, le MetaLab, et un rapport PDF.</p>
    <h3>2. Ce que les résultats sont, et ne sont pas</h3>
    <p>Les valeurs sont des estimations issues d'un modèle, calculées à partir de la puissance, sans mesure de lactate ni d'échanges gazeux. Elles servent à suivre ta progression et à orienter ton entraînement. Elles ne remplacent pas un test en laboratoire. MetaCyclist n'est pas un dispositif médical et ne donne pas d'avis médical.</p>
    <h3>3. Ta santé d'abord</h3>
    <p>Le protocole comporte des efforts maximaux. Ne le fais que si tu es en bonne santé et habitué à l'effort intense. Demande l'avis d'un médecin avant si tu as une maladie cardiaque ou respiratoire, si tu reprends après une longue pause, si tu as plus de 40 ans sans suivi médical récent, ou au moindre doute. Arrête tout de suite en cas de douleur dans la poitrine, de malaise, de vertige ou d'essoufflement anormal. Tu réalises le test sous ta propre responsabilité, sur une route adaptée et dans le respect du code de la route.</p>
    <h3>4. Ton compte</h3>
    <p>Un compte par personne, avec une adresse e-mail valide. Tu es responsable de la confidentialité de ton mot de passe. Âge minimum : 16 ans.</p>
    <h3>5. Accès coaché et accès public</h3>
    <p>Les athlètes coachés par ${who()} utilisent l'outil dans le cadre de leur suivi, sans paiement sur le site. Les autres utilisateurs débloquent leurs tests à l'unité. Le prix et les conditions sont affichés avant tout paiement.</p>
    ${paying() ? `<h3>6. Paiement et rétractation</h3>
    <p>Le paiement est traité par Stripe. Un paiement débloque un test : tu disposes de 14 jours, à partir du premier dépôt de fichiers, pour déposer et corriger tes fichiers. Le rapport est un contenu numérique fourni immédiatement : en lançant le calcul de ton profil, tu demandes que le service commence tout de suite et tu renonces à ton droit de rétractation pour ce test. Tant qu'aucun calcul n'a été lancé, tu peux demander le remboursement dans les 14 jours qui suivent le paiement.</p>` : ''}
    <h3>${paying() ? 7 : 6}. Responsabilité</h3>
    <p>${who()} met tout en œuvre pour fournir un outil fiable, sans pouvoir garantir l'exactitude des estimations ni la disponibilité permanente du service. Les décisions d'entraînement que tu prends à partir des résultats restent les tiennes.</p>
    <h3>${paying() ? 8 : 7}. Propriété</h3>
    <p>Le site, ses textes et ses méthodes de calcul appartiennent à ${who()}. Tes données t'appartiennent : tu peux les télécharger et les effacer quand tu veux.</p>
    <h3>${paying() ? 9 : 8}. Fin du service</h3>
    <p>Tu peux supprimer ton compte à tout moment depuis ton profil. Un compte peut être suspendu en cas d'abus.</p>`;

  const mentions = () => `
    <h3>Éditeur</h3>
    <p>${identity()}</p>
    <h3>Hébergement</h3>
    <p>Pages du site : GitHub Pages (GitHub, Inc., San Francisco, États-Unis). Base de données et connexion : Supabase, serveurs à Francfort (Allemagne).</p>
    <h3>Crédits</h3>
    <p>Polices Archivo et IBM Plex Sans (licence SIL Open Font). Graphiques : Chart.js. Les références scientifiques sont citées dans chaque fiche d'explication.</p>`;

  window.LEGAL = {
    version: VERSION,
    pages: {
      confidentialite: { title: 'Politique de confidentialité', html: confidentialite },
      conditions: { title: "Conditions d'utilisation", html: conditions },
      mentions: { title: 'Mentions légales', html: mentions }
    },
    consentTerms: "J'ai lu et j'accepte les conditions d'utilisation et la politique de confidentialité. J'ai 16 ans ou plus.",
    consentHealth: "J'accepte que MetaCyclist traite mes données de santé (poids, masse grasse, fréquence cardiaque, indicateurs physiologiques estimés) pour calculer mon profil et, si je suis coaché, les rendre visibles à mon coach."
  };
})();
