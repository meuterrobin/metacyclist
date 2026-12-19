/* Explications des paramètres : ce que c'est, pourquoi ça compte, comment c'est calculé ici, ce que disent les études,
   quels types de séances le font bouger. Les références renvoient aux articles d'origine. */
window.REFS = {
  mader1986: { a: 'Mader A, Heck H.', y: 1986, t: 'A theory of the metabolic origin of "anaerobic threshold"', j: 'Int J Sports Med 7 (Suppl 1) : 45-65' },
  wackerhage2022: { a: 'Wackerhage H, Gehlert S, Schulz H, Weber S, Ring-Dimitriou S, Heine O.', y: 2022, t: 'Lactate thresholds and the simulation of human energy metabolism: contributions by the Cologne Sports Medicine Group in the 1970s and 1980s', j: 'Front Physiol 13 : 899670', u: 'https://doi.org/10.3389/fphys.2022.899670' },
  hauser2014: { a: 'Hauser T, Adam J, Schulz H.', y: 2014, t: 'Comparison of calculated and experimental power in maximal lactate-steady state during cycling', j: 'Theor Biol Med Model 11 : 25', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4052616/' },
  hommel2019: { a: 'Hommel J, Öhmichen S, Rudolph UM, Hauser T, Schulz H.', y: 2019, t: 'Effects of six-week sprint interval or endurance training on calculated power in maximal lactate steady state', j: 'Biol Sport 36 (1) : 47-54', u: 'https://doi.org/10.5114/biolsport.2018.78906' },
  wackerhage2025: { a: 'Wackerhage H, Kabasakalis A, Seiler S, Heck H.', y: 2025, t: 'Is the vLamax for glycolysis what the VO2max is for oxidative phosphorylation?', j: 'Sports Med 55 (8) : 1853-1866', u: 'https://doi.org/10.1007/s40279-025-02259-6' },
  jones2019: { a: 'Jones AM, Burnley M, Black MI, Poole DC, Vanhatalo A.', y: 2019, t: "The maximal metabolic steady state: redefining the 'gold standard'", j: 'Physiol Rep 7 (10) : e14098', u: 'https://doi.org/10.14814/phy2.14098' },
  monod1965: { a: 'Monod H, Scherrer J.', y: 1965, t: 'The work capacity of a synergic muscular group', j: 'Ergonomics 8 (3) : 329-338' },
  skiba2012: { a: 'Skiba PF, Chidnok W, Vanhatalo A, Jones AM.', y: 2012, t: 'Modeling the expenditure and reconstitution of work capacity above critical power', j: 'Med Sci Sports Exerc 44 (8) : 1526-1532', u: 'https://doi.org/10.1249/MSS.0b013e3182517a80' },
  ronnestad2015: { a: 'Rønnestad BR, Hansen J, Vegge G, Tønnessen E, Slettaløkken G.', y: 2015, t: 'Short intervals induce superior training adaptations compared with long intervals in cyclists: an effort-matched approach', j: 'Scand J Med Sci Sports 25 (2) : 143-151', u: 'https://doi.org/10.1111/sms.12165' },
  ronnestad2020: { a: 'Rønnestad BR, Hansen J, Nygaard H, Lundby C.', y: 2020, t: 'Superior performance improvements in elite cyclists following short-interval vs effort-matched long-interval training', j: 'Scand J Med Sci Sports 30 (5) : 849-857', u: 'https://doi.org/10.1111/sms.13627' },
  achten2003: { a: 'Achten J, Jeukendrup AE.', y: 2003, t: 'Maximal fat oxidation during exercise in trained men', j: 'Int J Sports Med 24 (8) : 603-608', u: 'https://doi.org/10.1055/s-2003-43265' },
  achten2003b: { a: 'Achten J, Jeukendrup AE.', y: 2003, t: 'The effect of pre-exercise carbohydrate feedings on the intensity that elicits maximal fat oxidation', j: 'J Sports Sci 21 (12) : 1017-1024', u: 'https://doi.org/10.1080/02640410310001641403' },
  achten2004: { a: 'Achten J, Jeukendrup AE.', y: 2004, t: 'Relation between plasma lactate concentration and fat oxidation rates over a wide range of exercise intensities', j: 'Int J Sports Med 25 (1) : 32-37', u: 'https://doi.org/10.1055/s-2003-45231' }
};

/* Types de séances, en langage de zones : chacun lit ses propres watts dans son tableau de zones.
   tag : « étude » quand un essai publié appuie le format, « terrain » quand il vient de la pratique des entraîneurs. */
window.SESSIONS = {
  z2: { n: 'Endurance longue', d: '2 à 5 h en Z2, sous ton SL1, régulier. La base de tout le reste.', tag: 'terrain' },
  tempo: { n: 'Tempo et sweet spot longs', d: '2 à 3 blocs de 20 à 40 min entre le haut de Z3 et le bas de Z4, cadence plutôt basse (70 à 80 tr/min).', tag: 'terrain' },
  sit: { n: 'Sprints longs répétés', d: '4 à 6 sprints de 30 s à fond, récupération longue entre chaque. Format de l\'étude Hommel 2019.', tag: 'étude', ref: 'hommel2019' },
  sprint: { n: 'Sprints courts', d: '6 à 10 sprints de 6 à 10 s, départ arrêté ou lancé, 3 à 5 min de récupération complète.', tag: 'terrain' },
  force: { n: 'Musculation lourde', d: 'Squat, presse : 3 à 5 séries de 3 à 6 répétitions lourdes, 1 à 2 fois par semaine.', tag: 'terrain' },
  i3015: { n: 'Intervalles courts 30/15', d: '3 séries de 13 × 30 s en haut de Z5, 15 s faciles entre les efforts, 3 min entre les séries.', tag: 'étude', ref: 'ronnestad2020' },
  i3030: { n: '30/30 pour commencer', d: '2 séries de 8 à 12 × 30 s en Z5, 30 s faciles. On allonge ensuite vers 40/20 puis 30/15.', tag: 'terrain' },
  long: { n: 'Intervalles longs', d: '4 à 6 × 4 à 5 min en Z5, récupération de 2 à 3 min.', tag: 'étude', ref: 'ronnestad2015' },
  seuil: { n: 'Blocs au seuil', d: '2 × 20 min ou 3 × 15 min en Z4, 5 min de récupération.', tag: 'terrain' },
  overunder: { n: 'Over-under', d: '3 × 12 min en alternant 2 min juste sous SL2 et 1 min juste au-dessus.', tag: 'terrain' },
  light: { n: 'Sortie facile, glucides légers avant', d: 'De temps en temps, une sortie en Z2 sans charger en glucides juste avant. Jamais sur une séance intense ni une sortie de plus de 3 h.', tag: 'terrain' }
};

window.EXPLAIN = {
  vlamax: {
    title: 'VLamax', unit: 'mmol/L/s', color: 'gly', evidence: 'limité',
    what: "La vitesse maximale à laquelle tes muscles produisent du lactate. C'est la puissance de ta filière glycolytique, celle qui brûle du sucre très vite pour les efforts courts et violents.",
    why: "Elle règle deux choses à la fois. Plus elle est haute, plus tu es explosif, mais plus tu produis de lactate à chaque intensité et plus tu brûles de glucides. Plus elle est basse, plus ton seuil monte et plus tu économises ton glycogène.",
    how: "En laboratoire, on la mesure avec un sprint de 15 s et des prises de sang. Ici, pas de prise de sang : elle est estimée à partir de l'énergie de ton meilleur sprint de 20 s, une fois retirées la part aérobie et la part de phosphocréatine. L'outil la confronte ensuite à tes efforts de 3, 6 et 12 minutes. C'est une estimation, faite pour suivre ton évolution d'un test à l'autre.",
    move: [
      "D'après une étude, elle baisse avec les sprints de 30 s répétés. Les entraîneurs observent aussi une baisse avec beaucoup de volume d'endurance et de tempo.",
      "Elle se maintient ou monte avec les sprints très courts à récupération complète et la musculation lourde. Ici, ce sont surtout les entraîneurs qui le disent : les études manquent."
    ],
    science: [
      { t: "Le concept vient du modèle de Mader et Heck : le seuil naît de l'équilibre entre la production de lactate (plafonnée par la VLamax) et son élimination par l'oxydation (plafonnée par la VO2max).", r: ['mader1986', 'wackerhage2022'] },
      { t: "Chez 13 hommes testés en laboratoire, le seuil mesuré était lié de près à la VO2max (r = 0,84) et très peu à la VLamax seule (r = −0,2). La VLamax ne prédit pas le seuil à elle seule : elle le module, à VO2max donnée.", r: ['hauser2014'] },
      { t: "Six semaines de sprints de 30 s à fond (4 à 6 par séance, 3 fois par semaine) ont fait baisser la VLamax de tous les participants et monter leur seuil calculé. C'est l'inverse de ce qu'on entend souvent sur les sprints.", r: ['hommel2019'] },
      { t: "La mesure elle-même reste discutée. Une revue de 2025 liste ses limites (part aérobie du sprint non corrigée, phase sans lactate difficile à fixer) et propose de la redéfinir.", r: ['wackerhage2025'] }
    ],
    sessions: { 'Pour la faire baisser': ['z2', 'tempo', 'sit'], 'Pour la garder ou la remonter': ['sprint', 'force'] },
    impact: "À VO2max égale, une VLamax plus basse fait monter SL1, SL2 et FatMax, et baisse ta consommation de glucides. En échange, tu perds du punch sur les efforts de moins d'une minute.",
    trap: "Trop basse n'est pas mieux. Sous 0,3 environ, tu manques de puissance pour suivre une attaque, sprinter ou relancer en sortie de virage. La bonne valeur dépend de ta discipline : un grimpeur ou un triathlète longue distance vise bas, un puncheur ou un coureur de critérium a besoin de plus. Les fourchettes par discipline viennent de la pratique des entraîneurs, pas d'études."
  },
  vo2max: {
    title: 'VO2max', unit: 'ml/kg/min', color: 'aero', evidence: 'solide',
    what: "La quantité maximale d'oxygène que ton corps peut utiliser par minute, rapportée à ton poids. C'est la taille de ton moteur aérobie.",
    why: "C'est le plafond. Tous tes seuils sont une fraction de la VO2max : si le plafond monte, tout le reste peut monter avec lui.",
    how: "Ici elle n'est pas mesurée avec un masque : elle est calculée depuis ta PMA, avec un coût en oxygène fixe de 11,7 ml par minute et par watt, plus la consommation de repos. Ton rendement réel peut s'en écarter de quelques pourcents. La valeur sert d'abord à te comparer à toi-même.",
    move: [
      "Elle monte avec les intervalles près de la PMA, courts ou longs, un bon volume d'endurance, et la perte de masse grasse (puisqu'elle est exprimée par kilo).",
      "Elle baisse avec l'arrêt de l'entraînement, la prise de poids, et de longues périodes sans intensité."
    ],
    science: [
      { t: "Dix semaines avec 2 séances d'intervalles par semaine : les efforts courts (30 s d'effort, 15 s de récupération, en séries) ont fait progresser la VO2max de 8,7 %, contre 2,6 % pour des intervalles longs à effort perçu égal.", r: ['ronnestad2015'] },
      { t: "Chez des cyclistes élites, 9 séances en 3 semaines de 3 × 13 × 30 s / 15 s : +3,7 % de puissance maximale aérobie et +4,7 % sur 20 minutes, contre −0,3 % et −1,4 % avec 4 × 5 min. La VO2max, elle, n'a pas évolué différemment entre les deux groupes : à ce niveau, la marge est faible.", r: ['ronnestad2020'] },
      { t: "Soixante minutes d'endurance entre 1,5 et 2,5 mmol/L de lactate, 3 fois par semaine pendant 6 semaines, ont fait monter la VO2max de tous les participants d'une autre étude.", r: ['hommel2019'] }
    ],
    sessions: { 'Pour la faire monter': ['i3030', 'i3015', 'long', 'z2'] },
    impact: "Chaque point de VO2max gagné déplace SL2 de quelques watts vers le haut et augmente aussi la puissance à FatMax. C'est le levier le plus rentable quand ta VLamax est déjà dans la bonne fourchette.",
    trap: "Elle répond vite au début puis lentement. Vouloir la forcer avec trop de séances de PMA par semaine mène au surmenage : deux séances de qualité valent mieux que quatre médiocres."
  },
  pma: {
    title: 'PMA', unit: 'W', color: 'aero', evidence: 'solide',
    what: "Puissance maximale aérobie : la puissance que tu tiens environ 5 minutes, à laquelle tu atteins ta VO2max.",
    why: "C'est la traduction en watts de ton moteur aérobie. Elle décide des bosses de 3 à 8 minutes, des échappées, des fins de course.",
    how: "Elle est lue sur ta courbe puissance-durée, tracée à partir de tes efforts de 3, 6 et 12 minutes : c'est la puissance que cette courbe donne pour 5 minutes.",
    move: ["Elle suit la VO2max, et dépend aussi de ton rendement et de ta réserve anaérobie.", "Les intervalles de 30 s à 5 min en Z5 la font monter."],
    science: [
      { t: "Les intervalles courts enchaînés (30 s / 15 s) ont donné de meilleurs gains de puissance maximale aérobie que des intervalles longs à effort égal, chez des cyclistes entraînés comme chez des élites.", r: ['ronnestad2015', 'ronnestad2020'] }
    ],
    sessions: { 'Pour la faire monter': ['i3030', 'i3015', 'long'] },
    impact: "Une PMA plus haute relève le plafond sous lequel se placent SL1 et SL2.",
    trap: "Regarde-la en W/kg dès que la route monte. Si ton effort de 3 minutes n'était pas à fond, elle est sous-estimée, et la VO2max avec elle."
  },
  sl2: {
    title: 'SL2 (seuil, MLSS)', unit: 'W', color: 'la', evidence: 'modéré',
    what: "Le deuxième seuil lactique : la puissance la plus haute où ton corps élimine encore autant de lactate qu'il en produit. Au-dessus, le lactate s'accumule et l'effort a une durée limitée.",
    why: "C'est le meilleur indicateur de performance sur les efforts de 20 minutes à 1 heure : contre-la-montre, cols, échappées longues.",
    how: "Le modèle cherche la puissance où ta production de lactate (qui dépend de ta VLamax) rejoint ta capacité maximale à l'éliminer (qui dépend de ta VO2max). Le résultat est ensuite comparé à ta puissance critique, mesurée directement sur tes efforts : le seuil ne peut pas la dépasser.",
    move: [
      "Il monte quand la VO2max monte ou quand la VLamax baisse. Les deux leviers s'additionnent.",
      "Le travail au seuil, le sweet spot et les over-under allongent aussi le temps que tu peux y passer."
    ],
    science: [
      { t: "Quand VO2max et VLamax sont mesurées en laboratoire, le seuil calculé par ce modèle suit bien le seuil mesuré : 229 W contre 217 W en moyenne, corrélation de 0,92, avec un écart individuel typique de 20 W (13 hommes).", r: ['hauser2014'] },
      { t: "Ici, VO2max et VLamax sont elles-mêmes estimées depuis ta puissance. L'incertitude est donc plus grande qu'au laboratoire, et c'est pour ça que l'outil affiche toujours la concordance avec ta puissance critique." },
      { t: "La puissance critique se situe en général un peu au-dessus du seuil lactique. Les deux marquent la même frontière : au-dessus, l'effort ne se stabilise plus.", r: ['jones2019'] }
    ],
    sessions: { 'Pour le faire monter et tenir plus longtemps': ['seuil', 'tempo', 'overunder'] },
    impact: "C'est la valeur à régler comme FTP dans tes applications. Tes zones d'entraînement sont ancrées dessus.",
    trap: "Le chiffre ne dit pas combien de temps tu le tiens. Deux cyclistes avec le même SL2 peuvent tenir 30 ou 60 minutes."
  },
  sl1: {
    title: 'SL1', unit: 'W', color: 'la', evidence: 'modéré',
    what: "Le premier seuil lactique : la puissance où le lactate commence à monter au-dessus de son niveau de repos. En dessous, tu es en endurance vraie, tenable des heures.",
    why: "Il fixe le haut de ta zone d'endurance. C'est la frontière à ne pas dépasser sur les sorties faciles, et l'allure des épreuves très longues.",
    how: "Il n'existe pas une seule définition du premier seuil. Ici, c'est la puissance où le lactate à l'état stable, calculé par le modèle, dépasse de 1 mmol/L son niveau de base.",
    move: ["Il monte avec le volume d'endurance, le tempo, et la baisse de la VLamax.", "Il descend si tu fais tout trop fort et pas assez de volume facile."],
    science: [
      { t: "Dans une étude sur des sportifs d'endurance, le premier décollage du lactate se produisait à la même intensité que le pic d'oxydation des graisses. SL1 et FatMax sont deux lectures du même point de bascule.", r: ['achten2004'] }
    ],
    sessions: { 'Pour le faire monter': ['z2', 'tempo'] },
    impact: "Un SL1 élevé, proche de SL2, signe un profil très endurant. Un grand écart entre les deux signe un profil plus explosif.",
    trap: "C'est la valeur la moins précise du rapport : fie-toi aussi à tes sensations (respiration calme, conversation possible)."
  },
  cp: {
    title: "CP et W'", unit: 'W · kJ', color: 'ink', evidence: 'solide',
    what: "La puissance critique (CP) est mesurée directement sur tes efforts de 3, 6 et 12 minutes : c'est la puissance que tu pourrais tenir longtemps. W' est ta réserve d'énergie au-dessus de CP, ta batterie pour les efforts intenses.",
    why: "CP sert de vérification indépendante de SL2 : les deux doivent raconter la même histoire. W' dit combien d'attaques ou de relances tu peux encaisser.",
    how: "Une droite est ajustée sur tes trois efforts (puissance en fonction de l'inverse de la durée). Son point de départ donne CP, sa pente donne W'. Si un effort est moins puissant qu'un effort plus long, il est écarté : il n'était pas à fond.",
    move: ["CP suit SL2 et la VO2max.", "W' monte avec le travail au-dessus de CP : intervalles en Z5 et Z6, sprints longs."],
    science: [
      { t: "La relation entre puissance et durée d'effort est décrite depuis les années 1960 : une puissance tenable longtemps, et une réserve de travail finie au-dessus.", r: ['monod1965'] },
      { t: "CP marque la limite entre les efforts où l'organisme se stabilise et ceux où il dérive jusqu'à l'épuisement.", r: ['jones2019'] },
      { t: "Le modèle W'bal suit la vidange et la recharge de W' pendant une séance. C'est lui qui sert à juger si une séance d'intervalles est faisable pour toi.", r: ['skiba2012'] }
    ],
    impact: "Ton coach s'en sert pour vérifier qu'une séance d'intervalles est faisable pour toi avant de te la donner.",
    trap: "Si un des trois efforts n'était pas à fond, CP et W' sont faussés. D'où l'importance de refaire le test dans les mêmes conditions."
  },
  fatmax: {
    title: 'FatMax', unit: 'W', color: 'fat', evidence: 'modéré',
    what: "La puissance à laquelle tu brûles le plus de graisses par heure. En dessous tu dépenses peu, au-dessus ton corps bascule de plus en plus vers les glucides.",
    why: "Tes réserves de glycogène sont limitées, tes réserves de graisses presque pas. Plus tu brûles de graisses à une puissance donnée, plus tu arrives frais dans le final d'une épreuve longue.",
    how: "En laboratoire, on la mesure en analysant l'air que tu respires. Ici, elle vient du modèle : c'est la part de ta dépense qui n'est pas couverte par la glycolyse. Les watts sont un bon repère, les grammes par heure un ordre de grandeur.",
    move: [
      "FatMax monte avec le volume d'endurance, la baisse de la VLamax et la hausse de la VO2max.",
      "Ce que tu manges avant de rouler la déplace d'une sortie à l'autre."
    ],
    science: [
      { t: "Chez 55 hommes entraînés en endurance, l'oxydation maximale des graisses était de 0,52 g/min en moyenne (environ 31 g/h), atteinte vers 62 % de la VO2max, avec de grands écarts d'un sportif à l'autre.", r: ['achten2003'] },
      { t: "Manger des glucides avant de rouler la fait baisser : avec 75 g de glucose 45 minutes avant l'effort, le maximum passait de 0,46 à 0,33 g/min.", r: ['achten2003b'] }
    ],
    sessions: { 'Pour la faire monter': ['z2', 'tempo', 'light'] },
    impact: "Quand FatMax monte, ta consommation de glucides baisse à toutes les intensités sous le seuil : tu as besoin de moins manger pour la même puissance, et tu tiens plus longtemps.",
    trap: "Ça ne veut pas dire rouler sans manger en course. En compétition, on mange des glucides. FatMax se construit à l'entraînement, sur les sorties faciles."
  },
  cho: {
    title: 'Glucides au seuil', unit: 'g/h', color: 'gly', evidence: 'limité',
    what: "Ce que ton corps brûle en glucides par heure quand tu roules juste sous SL2.",
    why: "Tu ne peux pas manger autant que ce que tu brûles à haute intensité : au-delà de ce que ton intestin absorbe, tu vides ton réservoir. Ce chiffre dit combien de temps tu peux tenir fort avant la panne.",
    how: "C'est une sortie du modèle : la dépense d'énergie à cette puissance, multipliée par la part couverte par la glycolyse. Aucun gaz n'est mesuré.",
    move: ["Il baisse quand la VLamax baisse.", "Il monte avec la puissance : un seuil plus haut coûte plus cher en valeur absolue."],
    impact: "Il sert à construire ton plan de ravitaillement en course.",
    trap: "C'est un ordre de grandeur, à affiner avec ton expérience de terrain."
  }
};
