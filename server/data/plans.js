// Offres d'abonnement du Simulateur BEPC (définies par le fondateur).
// Les quotas sont des limites de *simulations terminées* sur une fenêtre glissante.

export const PLANS = {
  decouverte: {
    id: 'decouverte',
    name: 'Découverte',
    tagline: 'Pour tester l’outil avant de s’abonner',
    price: 0,
    currency: 'XOF',
    interval: 'month',
    months: 0,
    tier: 0,
    fullPerMonth: 1,        // 1 simulation complète terminée / mois
    subjectPerMonth: 1,     // 1 épreuve isolée terminée…
    subjectWindowDays: 7,   // …par semaine
    features: [
      '1 simulation complète par mois (ou 1 matière par semaine)',
      'Note sur 20 et relevé de notes par matière',
      '1 point faible affiché',
      'Verdict d’admission verrouillé (débloqué en s’abonnant)',
    ],
  },
  essentiel: {
    id: 'essentiel',
    name: 'Essentiel',
    tagline: 'Pour un élève qui révise chaque week-end',
    price: 1000,
    currency: 'XOF',
    interval: 'month',
    months: 1,
    tier: 1,
    fullPerMonth: 4,
    subjectPerMonth: 5,
    subjectWindowDays: 30,
    features: [
      '4 simulations complètes par mois + 5 épreuves isolées',
      'Tout le contenu de l’offre Découverte',
      'Verdict d’admission (Admis / Ajourné) débloqué',
      'Bilan complet des points forts / points faibles',
      'Corrections détaillées des exercices échoués',
      'Recommandations des chapitres à revoir',
    ],
  },
  reussite: {
    id: 'reussite',
    name: 'Réussite',
    tagline: 'Illimitée — pour les candidats en dernière ligne droite',
    price: 2000,
    currency: 'XOF',
    interval: 'month',
    months: 1,
    tier: 2,
    fullPerMonth: Infinity,
    subjectPerMonth: Infinity,
    subjectWindowDays: 30,
    features: [
      'Simulations complètes et par matière illimitées',
      'Tout le contenu de l’offre Essentiel',
      'Génération IA à l’infini de nouveaux sujets',
      'Plan de révision personnalisé priorisé par coefficient',
      'Historique et courbe d’évolution des notes',
      'Mode chronométré conditions réelles d’examen',
    ],
  },
  pass_trimestre: {
    id: 'pass_trimestre',
    name: 'Pass Trimestre BEPC',
    tagline: 'L’offre Réussite pendant 3 mois (avril → juin)',
    price: 5000,
    currency: 'XOF',
    interval: 'quarter',
    months: 3,
    tier: 2,
    // Mise en avant commerciale
    featured: true,
    badge: 'Recommandé · Meilleur rapport qualité/prix',
    compareAtPrice: 6000,
    saving: 1000,
    perMonth: 1667,
    cta: 'Je prends le Pass Trimestre',
    fullPerMonth: Infinity,
    subjectPerMonth: Infinity,
    subjectWindowDays: 30,
    features: [
      'Tout le contenu de l’offre Réussite pendant 3 mois',
      'Simulations complètes et par matière illimitées',
      'Génération IA illimitée + plan de révision personnalisé',
      'Idéal pour les parents : un seul paiement',
      'Couvre toute la période des révisions (avril → juin)',
    ],
  },
};

export function getPlan(id) {
  return PLANS[id] || null;
}

// Liste publique (sans champs internes) pour l'API /api/billing/plans.
export function publicPlans() {
  return Object.values(PLANS).map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline,
    price: p.price,
    currency: p.currency,
    interval: p.interval,
    tier: p.tier,
    features: p.features,
    featured: !!p.featured,
    badge: p.badge || null,
    compareAtPrice: p.compareAtPrice || null,
    saving: p.saving || null,
    perMonth: p.perMonth || null,
    cta: p.cta || null,
  }));
}

export function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}
