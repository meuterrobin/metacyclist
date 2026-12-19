/* Explications des paramètres : ce que c'est, pourquoi ça compte, ce qui le fait bouger, ce que ça change ailleurs. */
window.EXPLAIN = {
  vlamax: {
    title: 'VLamax', unit: 'mmol/L/s', color: 'gly',
    what: "La vitesse maximale à laquelle tes muscles produisent du lactate. C'est la puissance de ta filière glycolytique, celle qui brûle du sucre très vite pour les efforts courts et violents.",
    why: "Elle règle deux choses à la fois. Plus elle est haute, plus tu es explosif, mais plus tu produis de lactate à chaque intensité et plus tu brûles de glucides. Plus elle est basse, plus ton seuil monte et plus tu économises ton glycogène.",
    move: [
      "Elle baisse avec : le volume d'endurance, le sweet spot et le seuil (surtout à basse cadence), les sorties avec peu de glucides disponibles, et l'absence de sprints.",
      "Elle monte avec : les sprints maximaux à récupération complète, les efforts de 30 s à 1 min, la musculation lourde, et une alimentation riche en glucides autour de ces séances."
    ],
    impact: "À VO2max égale, une VLamax plus basse fait monter SL1, SL2 et FatMax, et baisse ta consommation de glucides. En échange, tu perds du punch sur les efforts de moins d'une minute.",
    trap: "Trop basse n'est pas mieux. Sous 0,3 environ, tu manques de puissance pour suivre une attaque, sprinter ou relancer en sortie de virage, et ta PMA peut plafonner car la glycolyse alimente aussi les efforts de 3 à 5 minutes. La bonne valeur dépend de ta discipline : un grimpeur ou un triathlète longue distance vise bas, un puncheur ou un coureur de critérium a besoin de plus."
  },
  vo2max: {
    title: 'VO2max', unit: 'ml/kg/min', color: 'aero',
    what: "La quantité maximale d'oxygène que ton corps peut utiliser par minute, rapportée à ton poids. C'est la taille de ton moteur aérobie. Ici elle est estimée à partir de ta PMA.",
    why: "C'est le plafond. Tous tes seuils sont une fraction de la VO2max : si le plafond monte, tout le reste peut monter avec lui.",
    move: [
      "Elle monte avec : les intervalles longs près de la PMA (3 à 5 min), les formats courts type 30/30 et 40/20, un gros volume d'endurance, et la perte de masse grasse (puisqu'elle est exprimée par kilo).",
      "Elle baisse avec : l'arrêt de l'entraînement, la prise de poids, et de longues périodes sans intensité."
    ],
    impact: "Chaque point de VO2max gagné déplace SL2 de quelques watts vers le haut et augmente aussi la puissance à FatMax. C'est le levier le plus rentable quand ta VLamax est déjà dans la bonne fourchette.",
    trap: "Elle répond vite au début puis lentement. Vouloir la forcer avec trop de séances de PMA par semaine mène au surmenage : deux séances de qualité valent mieux que quatre médiocres."
  },
  pma: {
    title: 'PMA', unit: 'W', color: 'aero',
    what: "Puissance maximale aérobie : la puissance que tu tiens environ 5 minutes, à laquelle tu atteins ta VO2max.",
    why: "C'est la traduction en watts de ton moteur aérobie. Elle décide des bosses de 3 à 8 minutes, des échappées, des fins de course.",
    move: ["Elle suit la VO2max, et dépend aussi de ton rendement et de ta capacité anaérobie.", "Les intervalles de 3 à 5 min et les formats 30/30 la font monter."],
    impact: "Une PMA plus haute relève le plafond sous lequel se placent SL1 et SL2.",
    trap: "Regarde-la en W/kg dès que la route monte."
  },
  sl2: {
    title: 'SL2 (seuil, MLSS)', unit: 'W', color: 'la',
    what: "Le deuxième seuil lactique : la puissance la plus haute où ton corps élimine encore autant de lactate qu'il en produit. Au-dessus, le lactate s'accumule et l'effort a une durée limitée.",
    why: "C'est le meilleur indicateur de performance sur les efforts de 20 minutes à 1 heure : contre-la-montre, cols, échappées longues.",
    move: [
      "Il monte quand la VO2max monte ou quand la VLamax baisse. Les deux leviers s'additionnent.",
      "Le travail au seuil, le sweet spot et les over-under allongent aussi le temps que tu peux y passer."
    ],
    impact: "C'est la valeur à régler comme FTP dans Intervals.icu. Tes zones d'entraînement sont ancrées dessus.",
    trap: "Le chiffre ne dit pas combien de temps tu le tiens. Deux cyclistes avec le même SL2 peuvent tenir 30 ou 60 minutes."
  },
  sl1: {
    title: 'SL1', unit: 'W', color: 'la',
    what: "Le premier seuil lactique : la puissance où le lactate commence à monter au-dessus de son niveau de repos. En dessous, tu es en endurance vraie, tenable des heures.",
    why: "Il fixe le haut de ta zone d'endurance. C'est la frontière à ne pas dépasser sur les sorties faciles, et l'allure des épreuves très longues.",
    move: ["Il monte avec le volume d'endurance, le tempo, et la baisse de la VLamax.", "Il descend si tu fais tout trop fort et pas assez de volume facile."],
    impact: "Un SL1 élevé, proche de SL2, signe un profil très endurant. Un grand écart entre les deux signe un profil plus explosif.",
    trap: "C'est la valeur la moins précise du rapport : fie-toi aussi à tes sensations (respiration calme, conversation possible)."
  },
  cp: {
    title: "CP et W'", unit: 'W · kJ', color: 'ink',
    what: "La puissance critique (CP) est mesurée directement sur tes efforts de 3, 6 et 12 minutes : c'est la puissance que tu pourrais tenir longtemps. W' est ta réserve d'énergie au-dessus de CP, ta batterie pour les efforts intenses.",
    why: "CP sert de vérification indépendante de SL2 : les deux doivent raconter la même histoire. W' dit combien d'attaques ou de relances tu peux encaisser.",
    move: ["CP suit SL2 et la VO2max.", "W' monte avec le travail anaérobie et les sprints, et suit en général la VLamax."],
    impact: "Ton coach s'en sert pour vérifier qu'une séance d'intervalles est faisable pour toi avant de te la donner.",
    trap: "Si un des trois efforts n'était pas à fond, CP et W' sont faussés. D'où l'importance de refaire le test dans les mêmes conditions."
  },
  fatmax: {
    title: 'FatMax', unit: 'W', color: 'fat',
    what: "La puissance à laquelle tu brûles le plus de graisses par heure. En dessous tu dépenses peu, au-dessus ton corps bascule de plus en plus vers les glucides.",
    why: "Tes réserves de glycogène sont limitées (environ 400 à 600 g), tes réserves de graisses presque pas. Plus tu brûles de graisses à une puissance donnée, plus tu arrives frais dans le final d'une épreuve longue.",
    move: [
      "FatMax monte avec le volume d'endurance, la baisse de la VLamax et la hausse de la VO2max.",
      "Les sorties longues sous SL1, parfois avec peu de glucides, sont le stimulus direct."
    ],
    impact: "Quand FatMax monte, ta consommation de glucides baisse à toutes les intensités sous le seuil : tu as besoin de moins manger pour la même puissance, et tu tiens plus longtemps.",
    trap: "Ça ne veut pas dire rouler sans manger en course. En compétition, on mange des glucides. FatMax se construit à l'entraînement."
  },
  cho: {
    title: 'Glucides au seuil', unit: 'g/h', color: 'gly',
    what: "Ce que ton corps brûle en glucides par heure quand tu roules juste sous SL2.",
    why: "Au-delà de 90 à 120 g/h, tu ne peux plus compenser en mangeant : tu vides ton réservoir. Ce chiffre dit combien de temps tu peux tenir fort avant la panne.",
    move: ["Il baisse quand la VLamax baisse.", "Il monte avec la puissance : un seuil plus haut coûte plus cher en valeur absolue."],
    impact: "Il sert à construire ton plan de ravitaillement en course.",
    trap: "C'est une estimation du modèle, à affiner avec ton expérience de terrain."
  }
};
