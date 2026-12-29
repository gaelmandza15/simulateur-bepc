// =====================================================================
//  Référentiel pédagogique — Programme officiel de 3ème (BEPC, Côte d'Ivoire)
//  Source : DPFC (Direction de la Pédagogie et de la Formation Continue),
//  Ministère de l'Éducation Nationale — programmes éducatifs et guides
//  d'exécution de 3ème (dpfc-ci.net).
//
//  Coefficients et barème usuels du BEPC ivoirien (7 épreuves, total coef 15).
//  Le champ `program` liste les leçons officielles : c'est à partir de CETTE
//  liste que l'IA génère les épreuves (voir services/generator.js).
// =====================================================================

export const SUBJECTS = [
  {
    key: 'maths',
    name: 'Mathématiques',
    coeff: 3,
    durationSec: 420,
    whyImportant:
      'Matière à coefficient 3 (le plus élevé avec le Français). Chaque point gagné en Mathématiques rapporte 3 points au total général.',
    program: [
      'Calcul littéral',
      'Propriétés de Thalès dans un triangle',
      'Racines carrées',
      'Triangle rectangle (Pythagore, sinus, cosinus, tangente)',
      'Calcul numérique (intervalles et inégalités)',
      'Angles inscrits',
      'Vecteurs',
      'Équations et inéquations du 1er degré dans ℝ',
      "Coordonnées d'un vecteur",
      'Équations de droites',
      'Statistique (moyenne, médiane, effectifs cumulés)',
      'Équations et inéquations dans ℝ × ℝ (systèmes)',
      'Applications affines',
      'Pyramides et cônes',
    ],
    bank: [
      {
        topic: 'Théorème de Thalès',
        context:
          'Dans un triangle ABC, M appartient au segment [AB] et N appartient au segment [AC] tels que (MN) // (BC). On donne AM = 4 cm, AB = 10 cm et BC = 15 cm.',
        q: 'Quelle est la longueur du segment [MN] ?',
        options: ['6 cm', '5 cm', '7,5 cm', '37,5 cm'],
        correct: 0,
        remediation:
          'La propriété de Thalès donne AM/AB = MN/BC, soit 4/10 = MN/15, donc MN = 6 cm. Révise la proportionnalité des longueurs dans les configurations de Thalès.',
      },
      {
        topic: 'Racines carrées',
        context: "On considère l'expression A = √75 - 2√12 + √27.",
        q: "Quelle est l'écriture simplifiée de A sous la forme a√3 ?",
        options: ['4√3', '8√3', '2√3', '6√3'],
        correct: 0,
        remediation:
          '√75 = 5√3, 2√12 = 4√3 et √27 = 3√3, donc A = (5 - 4 + 3)√3 = 4√3. Travaille la décomposition des nombres sous le radical.',
      },
      {
        topic: 'Équations et inéquations dans ℝ',
        context: "Résous dans ℝ l'équation (2x - 6)(x + 5) = 0.",
        q: "Quel est l'ensemble des solutions S ?",
        options: ['S = {-5 ; 3}', 'S = {5 ; -3}', 'S = {-6 ; 5}', 'S = {3 ; 5}'],
        correct: 0,
        remediation:
          "Un produit de facteurs est nul si l'un au moins des facteurs est nul : 2x - 6 = 0 donne x = 3 et x + 5 = 0 donne x = -5.",
      },
      {
        topic: 'Triangle rectangle (trigonométrie)',
        context: 'EFG est un triangle rectangle en E tel que EF = 6 cm et FG = 10 cm.',
        q: 'Quelle est la valeur de cos(EFG) ?',
        options: ['0,6', '0,8', '1,66', '0,75'],
        correct: 0,
        remediation:
          "Le cosinus d'un angle aigu vaut (côté adjacent) / (hypoténuse) = EF / FG = 6 / 10 = 0,6. Mémorise les formules trigonométriques de base.",
      },
    ],
  },
  {
    key: 'francais',
    name: 'Français (Comp. & Orth.)',
    coeff: 3,
    durationSec: 420,
    whyImportant:
      "L'ensemble Français (Composition et Orthographe) pèse coefficient 3. Une bonne maîtrise de la langue évite les points perdus en rédaction.",
    program: [
      'Étude de texte (compréhension, vocabulaire)',
      'Grammaire : classes et fonctions grammaticales',
      'La pronominalisation',
      "L'adverbe et le groupe adverbial",
      'Conjugaison : modes et temps (subjonctif, conditionnel)',
      'Orthographe et accords (participe passé, accords)',
      'Les types de textes (narratif, descriptif, argumentatif)',
      'Les figures de style',
      'La rédaction / composition française',
      "L'article de journal",
      "La dictée et l'orthographe d'usage",
    ],
    bank: [
      {
        topic: 'Figures de style',
        context:
          "Extrait : « L'école est le flambeau qui éclaire la marche d'une nation vers son avenir. »",
        q: 'Quelle figure de style est employée dans cette phrase ?',
        options: ['Une métaphore', 'Une comparaison', 'Une antithèse', 'Une hyperbole'],
        correct: 0,
        remediation:
          "L'école est assimilée directement au « flambeau » sans outil de comparaison (comme, tel que) : c'est une métaphore. Révise les procédés littéraires du commentaire de texte.",
      },
      {
        topic: 'Orthographe et accords',
        context:
          "Complète correctement : « Les feuilles d'exercices que le professeur nous a ... étaient bien ... »",
        q: 'Quelle graphie est correcte ?',
        options: [
          'distribuées / rédigées',
          'distribué / rédigées',
          'distribuées / rédigé',
          'distribué / rédigé',
        ],
        correct: 0,
        remediation:
          "Avec l'auxiliaire avoir, « distribuées » s'accorde avec le COD « que » (= les feuilles, féminin pluriel) placé avant le verbe. Révise les accords du participe passé.",
      },
      {
        topic: 'Texte argumentatif et connecteurs',
        context:
          'Dans un devoir de composition française, tu veux introduire une idée opposée à la thèse précédente.',
        q: "Quel connecteur logique exprime l'opposition ?",
        options: ['Toutefois', 'En effet', 'Par conséquent', "D'ailleurs"],
        correct: 0,
        remediation:
          "« Toutefois » marque l'opposition/concession, tandis que « Par conséquent » marque la conséquence et « En effet » l'explication.",
      },
      {
        topic: 'Analyse grammaticale',
        context:
          "Phrase : « Bien qu'il pleuve abondamment, les élèves se rendent au collège. »",
        q: "Quelle est la fonction de la proposition « Bien qu'il pleuve abondamment » ?",
        options: [
          'Subordonnée circonstancielle de concession',
          'Subordonnée circonstancielle de cause',
          'Subordonnée relative',
          'Subordonnée complétive',
        ],
        correct: 0,
        remediation:
          "La locution « Bien que » suivie du subjonctif introduit toujours une proposition circonstancielle de concession (opposition).",
      },
    ],
  },
  {
    key: 'pc',
    name: 'Physique-Chimie',
    coeff: 2,
    durationSec: 300,
    whyImportant:
      "Épreuve très structurée au BEPC ivoirien (coeff. 2) où les calculs de lois physiques et les équations-bilans rapportent rapidement des points.",
    program: [
      'Optique : les lentilles',
      "Optique : les défauts de l'œil et leurs corrections",
      "Mécanique : masse et poids d'un corps",
      'Mécanique : les forces',
      "Mécanique : équilibre d'un solide soumis à deux forces",
      'Mécanique : travail et puissance mécaniques',
      'Mécanique : énergie mécanique',
      'Électricité : puissance et énergie électriques',
      "Électricité : le conducteur ohmique (loi d'Ohm)",
      "Chimie : électrolyse et synthèse de l'eau",
      'Chimie : les alcanes',
      'Chimie : oxydation des corps purs simples',
      'Chimie : réduction des oxydes',
      'Chimie : solutions acides, basiques et neutres',
    ],
    bank: [
      {
        topic: "Électricité : loi d'Ohm",
        context:
          'Un conducteur ohmique de résistance R = 50 Ω est traversé par un courant d\'intensité I = 0,2 A.',
        q: 'Quelle est la tension U aux bornes de ce conducteur ?',
        options: ['10 V', '250 V', '5 V', '0,004 V'],
        correct: 0,
        remediation:
          "D'après la loi d'Ohm, U = R × I = 50 × 0,2 = 10 V. Revois les conversions d'unités (mA en A) et les formules P = U × I.",
      },
      {
        topic: "Électrolyse de l'eau",
        context: "Lors de l'électrolyse de l'eau, on recueille 20 cm³ de gaz à la cathode.",
        q: "Quel gaz se forme à la cathode et quel volume de dioxygène obtient-on à l'anode ?",
        options: [
          'Dihydrogène (20 cm³) et 10 cm³ de dioxygène',
          'Dioxygène (20 cm³) et 40 cm³ de dihydrogène',
          'Dihydrogène (20 cm³) et 40 cm³ de dioxygène',
          'Dioxyde de carbone et 10 cm³ de dihydrogène',
        ],
        correct: 0,
        remediation:
          "L'équation-bilan 2 H₂O → 2 H₂ + O₂ montre que le volume de dihydrogène (à la cathode) est le double de celui du dioxygène (à l'anode).",
      },
      {
        topic: 'Mécanique : poids et masse',
        context:
          "Un objet a une masse m = 5 kg. On prendra l'intensité de la pesanteur g = 10 N/kg.",
        q: 'Quelle est la valeur de son poids P ?',
        options: ['50 N', '5 N', '0,5 N', '50 kg'],
        correct: 0,
        remediation:
          'La relation entre poids et masse est P = m × g = 5 × 10 = 50 N. Ne confonds pas la masse (en kg) et le poids (en Newton).',
      },
      {
        topic: 'Optique : lentilles convergentes',
        context: 'Une lentille convergente a une distance focale f = 20 cm (soit 0,2 m).',
        q: 'Quelle est sa vergence C ?',
        options: ['5 δ (dioptries)', '20 δ (dioptries)', '0,05 δ (dioptries)', '2 δ (dioptries)'],
        correct: 0,
        remediation:
          'La vergence C = 1 / f avec f obligatoirement en mètres : C = 1 / 0,2 = 5 δ. Pense toujours à convertir les cm en m.',
      },
    ],
  },
  {
    key: 'svt',
    name: 'SVT',
    coeff: 2,
    durationSec: 300,
    whyImportant:
      "La SVT (coeff. 2) évalue la nutrition, la reproduction, le VIH et l'étude des sols ivoiriens.",
    program: [
      "Les aliments et l'Homme",
      'La digestion des aliments',
      'Le sang',
      'La transfusion sanguine',
      'La circulation sanguine',
      'Les grossesses précoces et les moyens de prévention',
      "L'infection au VIH",
      "Les caractéristiques d'un sol",
      'Les relations sols-plantes',
      'La dégradation des sols',
      "La protection et l'amélioration des sols",
    ],
    bank: [
      {
        topic: 'Digestion et enzymes',
        context:
          'Dans le tube digestif, les grosses molécules alimentaires sont transformées en nutriments.',
        q: "Quel est le produit final de la digestion de l'amidon ?",
        options: ['Le glucose', 'Les acides aminés', 'Les acides gras', 'Le glycérol'],
        correct: 0,
        remediation:
          "L'amidon (glucide complexe) est transformé en maltose puis en glucose. Les protéines donnent des acides aminés et les lipides des acides gras + glycérol.",
      },
      {
        topic: 'Circulation sanguine',
        context:
          'Le sang assure le transport du dioxygène des poumons vers les organes.',
        q: 'Quel constituant du sang fixe et transporte principalement le dioxygène ?',
        options: [
          'Les hématies (globules rouges)',
          'Les leucocytes (globules blancs)',
          'Les plaquettes sanguines',
          'Le plasma uniquement',
        ],
        correct: 0,
        remediation:
          "L'hémoglobine contenue dans les hématies fixe le dioxygène. Les leucocytes assurent la défense de l'organisme et les plaquettes la coagulation.",
      },
      {
        topic: "Sols de Côte d'Ivoire",
        context:
          "Les sols ferralitiques occupent une grande partie du sud forestier de la Côte d'Ivoire.",
        q: "Quelle pratique agricole protège efficacement un sol en pente contre l'érosion hydrique ?",
        options: [
          'La culture en terrasses et le reboisement',
          'Le brûlis systématique avant chaque semis',
          'Le labour dans le sens de la pente',
          'La suppression totale du couvert végétal',
        ],
        correct: 0,
        remediation:
          'La culture en terrasses (ou suivant les courbes de niveau) et le couvert végétal freinent le ruissellement et protègent la couche fertile du sol.',
      },
      {
        topic: 'Immunité et prévention (VIH)',
        context: 'Le VIH fragilise progressivement le système immunitaire humain.',
        q: 'Quelles cellules du système immunitaire sont ciblées par le VIH ?',
        options: [
          'Les lymphocytes T4',
          'Les globules rouges',
          'Les neurones moteurs',
          'Les cellules hépatiques',
        ],
        correct: 0,
        remediation:
          'Le VIH détruit progressivement les lymphocytes T4 (LT4), ce qui affaiblit les défenses immunitaires et expose aux maladies opportunistes.',
      },
    ],
  },
  {
    key: 'hg',
    name: 'Histoire-Géographie',
    coeff: 2,
    durationSec: 300,
    whyImportant:
      "Histoire de la Côte d'Ivoire et géographie économique nationale sont des classiques incontournables au BEPC (coeff. 2).",
    program: [
      "Histoire : le mouvement impérialiste et la colonisation en Côte d'Ivoire",
      "Histoire : l'accession de la Côte d'Ivoire à l'indépendance",
      "Histoire : les crises sociopolitiques de l'Afrique indépendante (guerre du Biafra, guerre du Rwanda)",
      'Histoire : la Deuxième Guerre mondiale (causes, caractères, conséquences)',
      "Histoire : l'Organisation des Nations Unies (ONU)",
      "Histoire : l'Union Africaine (UA)",
      "Géographie : les atouts naturels et humains du développement économique de la Côte d'Ivoire",
      "Géographie : les secteurs d'activités économiques de la Côte d'Ivoire",
      "Géographie : les problèmes du développement économique de la Côte d'Ivoire",
      "Géographie : étude économique de l'Afrique",
      "Géographie : la place de l'Afrique dans la mondialisation",
    ],
    bank: [
      {
        topic: "Décolonisation de la Côte d'Ivoire",
        context:
          "Le processus d'émancipation politique de la Côte d'Ivoire s'est accéléré après 1945 avec le PDCI-RDA.",
        q: "À quelle date précise la Côte d'Ivoire a-t-elle proclamé son indépendance ?",
        options: ['Le 7 août 1960', 'Le 4 décembre 1958', 'Le 9 avril 1946', 'Le 15 octobre 1950'],
        correct: 0,
        remediation:
          "La République de Côte d'Ivoire a été proclamée le 4 décembre 1958, et l'indépendance officielle a été proclamée le 7 août 1960 par Félix Houphouët-Boigny.",
      },
      {
        topic: 'Économie ivoirienne',
        context:
          "L'agriculture d'exportation constitue un pilier historique de l'économie de la Côte d'Ivoire.",
        q: "Pour quelle production agricole la Côte d'Ivoire occupe-t-elle le premier rang mondial ?",
        options: ['Le cacao', 'Le café arabica', 'Le coton', 'Le blé'],
        correct: 0,
        remediation:
          "La Côte d'Ivoire est le premier producteur mondial de cacao (fèves), exporté principalement via les ports autonomes d'Abidjan et de San-Pédro.",
      },
      {
        topic: 'Seconde Guerre mondiale et Afrique',
        context:
          'De nombreux Africains ont participé à la libération de l\'Europe entre 1939 et 1945.',
        q: "Quelle conférence de 1944 a ouvert la voie aux premières réformes dans les colonies françaises d'Afrique ?",
        options: [
          'La Conférence de Brazzaville',
          'La Conférence de Berlin',
          'La Conférence de Bandung',
          'La Conférence de Yalta',
        ],
        correct: 0,
        remediation:
          "La Conférence de Brazzaville (janvier-février 1944), convoquée par le général de Gaulle, a posé les bases de la suppression du travail forcé et de l'indigénat.",
      },
      {
        topic: 'Atouts physiques et ports de CI',
        context:
          "Le commerce extérieur ivoirien s'appuie sur deux grandes infrastructures portuaires.",
        q: 'Quels sont les deux ports maritimes autonomes de la Côte d\'Ivoire ?',
        options: [
          'Abidjan et San-Pédro',
          'Abidjan et Grand-Bassam',
          'San-Pédro et Sassandra',
          'Bouaké et Korhogo',
        ],
        correct: 0,
        remediation:
          "Le Port Autonome d'Abidjan (ouvert par le canal de Vridi en 1950) et le Port Autonome de San-Pédro assurent l'essentiel des échanges maritimes.",
      },
    ],
  },
  {
    key: 'anglais',
    name: 'Anglais',
    coeff: 2,
    durationSec: 300,
    whyImportant:
      "L'épreuve d'Anglais (écrit + oral, regroupée ici coeff. 2) récompense la maîtrise des temps grammaticaux et la compréhension de textes.",
    program: [
      'Life at school (school memories, work at school)',
      "Women at work (rural women, women's rights and duties)",
      'Travelling (means of transport, at the airport, tourism)',
      'Fashion (modern and traditional clothes)',
      'City or village (city life, village life, rural exodus)',
      'Human rights (my rights, my duties, tolerance)',
      'Hygiene and health (endemic diseases, HIV/AIDS)',
      'ICTs (the computer, the telephone, the Internet)',
      'Grammar : Past Simple (prétérit) and irregular verbs',
      'Grammar : conditionals and reported speech',
      'Grammar : comparisons and expressing opinions',
    ],
    bank: [
      {
        topic: 'Grammar : Past Simple vs Present Perfect',
        context: 'Complete the sentence: "Amina ... to Yamoussoukro two years ago."',
        q: 'Choose the correct verb form:',
        options: ['went', 'has gone', 'goes', 'will go'],
        correct: 0,
        remediation:
          "L'indicateur de temps passé révolu « two years ago » impose l'emploi du Past Simple (Prétérit) : « went ».",
      },
      {
        topic: 'Conditionals (Type 1)',
        context:
          'Complete the sentence: "If students revise regularly, they ... pass the BEPC exam."',
        q: 'Choose the right modal:',
        options: ['will', 'would', 'did', 'were'],
        correct: 0,
        remediation:
          "Dans le conditionnel de type 1 (If + Present Simple), la proposition principale utilise « will + base verbale ».",
      },
      {
        topic: 'Vocabulary : Environment',
        context:
          'Deforestation destroys wildlife habitats and increases soil erosion in rural areas.',
        q: 'What is the best synonym for "protecting the forest" in this context?',
        options: ['Reforestation', 'Pollution', 'Flooding', 'Urbanization'],
        correct: 0,
        remediation:
          "« Reforestation » désigne le reboisement, action clé étudiée dans l'unité sur la protection de l'environnement en 3ème.",
      },
    ],
  },
  {
    key: 'edhc',
    name: 'EDHC',
    coeff: 1,
    durationSec: 240,
    whyImportant:
      "Même avec un coefficient 1, l'EDHC est une matière stratégique pour gagner facilement des points bonus au-dessus de 15/20.",
    program: [
      "Les devoirs des parents et l'épanouissement de l'enfant",
      'La protection contre les violences faites aux personnes vulnérables',
      "Les organisations humanitaires et l'assistance aux populations en détresse",
      'Les comportements responsables face aux partis politiques et aux institutions de la République',
      'Le vote et la participation du citoyen à la vie de la Nation',
      "L'impôt et le développement de la nation",
      "L'utilisation rationnelle des biens publics",
      "Le projet d'entreprise et l'insertion sociale",
      'Les alliances entre les peuples Mandé et Gour et la cohésion sociale',
      "La lutte contre l'automédication et les maladies endémiques et parasitaires",
      'Les bienfaits du dépistage du VIH et la gestion de la vie',
      'La protection des parcs nationaux et des réserves forestières',
      "La gestion rationnelle de l'eau",
    ],
    bank: [
      {
        topic: 'Institutions de la République',
        context:
          'La Constitution de la République de Côte d\'Ivoire organise la séparation des pouvoirs.',
        q: "Quel organe est chargé de voter les lois et de contrôler l'action du gouvernement ?",
        options: [
          'Le Parlement (Assemblée nationale et Sénat)',
          'Le Conseil Constitutionnel',
          'La Cour de Cassation',
          'La Mairie',
        ],
        correct: 0,
        remediation:
          "Le pouvoir législatif est exercé par le Parlement composé de l'Assemblée nationale et du Sénat. Révise les trois pouvoirs (exécutif, législatif, judiciaire).",
      },
      {
        topic: 'Civisme fiscal et bien public',
        context:
          "L'État construit des écoles, des hôpitaux et des routes grâce au budget national.",
        q: 'Quel acte citoyen permet principalement de financer ces infrastructures publiques ?',
        options: [
          'Le paiement régulier des impôts et taxes',
          "Le refus de payer les factures d'eau",
          'La dégradation des biens publics',
          'Le travail informel sans déclaration',
        ],
        correct: 0,
        remediation:
          "L'impôt est une contribution citoyenne obligatoire qui finance les services publics (éducation, santé, sécurité, routes).",
      },
      {
        topic: "Droits de l'enfant",
        context:
          "La Convention relative aux droits de l'enfant protège chaque mineur.",
        q: "Parmi ces propositions, laquelle constitue un droit fondamental de l'enfant ?",
        options: [
          "Le droit à l'éducation et à la santé",
          "L'obligation d'exercer un travail dangereux",
          "L'interdiction d'avoir un extrait de naissance",
          "L'exclusion scolaire",
        ],
        correct: 0,
        remediation:
          "Tout enfant a droit à une identité (extrait de naissance), à l'éducation, à la santé et à la protection contre toute forme d'exploitation.",
      },
    ],
  },
];

export function getSubject(key) {
  return SUBJECTS.find((s) => s.key === key) || null;
}

export function getSubjectPublic() {
  return SUBJECTS.map((s) => ({
    key: s.key,
    name: s.name,
    coeff: s.coeff,
    durationSec: s.durationSec,
    lessonCount: s.program.length,
  }));
}
