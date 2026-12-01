/* Intégration facultative avec la plateforme des artifacts Claude (synchro + téléchargements).
   Dans une PWA hébergée normalement, tout ceci renvoie null et l'app reste 100 % locale. */

type Use = (name: string) => Promise<any>;
const use = (): Use | null => {
  const c = (window as any).claude;
  return c && typeof c.use === 'function' ? c.use.bind(c) : null;
};

export async function saveFile(filename: string, data: string, mime = 'text/plain'): Promise<'ok' | 'refused'> {
  const u = use();
  if (u) {
    try {
      const dl = await u('downloads');
      if (dl) { await dl.save({ filename, data }); return 'ok'; }
    } catch { return 'refused'; }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    return 'ok';
  } catch { return 'refused'; }
}

/** Synchro cloud par personne (si disponible) : renvoie load/save ou null. */
export async function cloudStore(): Promise<{ load: () => Promise<any | null>; save: (s: any) => Promise<void> } | null> {
  const u = use();
  if (!u) return null;
  try {
    const [db, user] = await Promise.all([u('db'), u('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    const ref = db.collection(`data/users/${id}`).doc('arc');
    return {
      load: async () => {
        const snap = await ref.get();
        const d = snap && typeof snap.data === 'function' ? snap.data() : snap;
        if (!d) return null;
        return typeof d.json === 'string' ? JSON.parse(d.json) : null;
      },
      save: async (s: any) => { await ref.set({ json: JSON.stringify(s), at: Date.now() }); },
    };
  } catch { return null; }
}
