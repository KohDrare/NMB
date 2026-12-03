/* Catégories de l'emploi du temps : chacune a son icône et sa couleur. */
export type CatK = 'cours' | 'etude' | 'exam' | 'sport' | 'travail' | 'rappel' | 'perso';
export const CATS: Record<CatK, { label: string; icon: string; color: string }> = {
  cours: { label: 'Cours', icon: '🎓', color: '#0a84ff' },
  etude: { label: 'Révision', icon: '📚', color: '#64d2ff' },
  exam: { label: 'Examen', icon: '📝', color: '#ff375f' },
  sport: { label: 'Entraînement', icon: '🏋️', color: '#30d158' },
  travail: { label: 'Travail', icon: '💼', color: '#ff9f0a' },
  rappel: { label: 'Rappel', icon: '🔔', color: '#ffd60a' },
  perso: { label: 'Perso', icon: '⭐', color: '#bf5af2' },
};
export const CAT_KEYS = Object.keys(CATS) as CatK[];

/** Devine la catégorie d'après le titre (pour les anciens rendez-vous et l'import Apple). */
export function guessCat(title: string, cat?: string): CatK {
  if (cat && cat in CATS) return cat as CatK;
  const t = title.toLowerCase();
  if (/exam|examen|partiel|interro|test /.test(t)) return 'exam';
  if (/r[ée]vision|blocus|[ée]tude|bloc d|r[ée]viser/.test(t)) return 'etude';
  if (/cours|ichec|néerl|neerl|math|td\b|tp\b|amphi|séminaire|seminaire|classe|école|ecole|fac|uni/.test(t)) return 'cours';
  if (/entra[iî]n|sport|match|basket|foot|muscu|salle|gym|course|run|boxe|natation|yoga/.test(t)) return 'sport';
  if (/chocolaterie|boulot|travail|shift|job|réunion|reunion|meeting|client|snack/.test(t)) return 'travail';
  if (/rappel|payer|appeler|penser|envoyer|rendre|acheter|rdv|médecin|medecin|dentiste/.test(t)) return 'rappel';
  return 'perso';
}
/** Type d'un événement importé : celui choisi pour son calendrier, sauf les examens qui restent des examens. */
export function impCat(title: string, calName: string, calCat?: CatK | 'auto'): CatK {
  const g = guessCat(title + ' ' + calName);
  if (!calCat || calCat === 'auto') return g;
  return g === 'exam' ? 'exam' : calCat;
}
export const fmtDur = (m?: number) => !m ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
