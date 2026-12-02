import type { ReactNode } from 'react';

/** En-tête de page : grand titre + une phrase qui dit à quoi sert la page. Bouton retour pour les sous-pages. */
export function PageHead({ title, sub, back, onBack, right }: { title: ReactNode; sub?: string; back?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="page-head">
      {onBack && <button className="back-btn" onClick={onBack}>‹ {back || 'Retour'}</button>}
      <div className="ph-row"><h1 className="screen-title">{title}</h1>{right}</div>
      {sub && <p className="page-sub">{sub}</p>}
    </header>
  );
}
