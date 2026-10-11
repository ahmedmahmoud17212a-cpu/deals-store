'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Brand } from './store-provider';
import { money, type Product } from '@/lib/catalog';
type Catalogue = { entries: Product[]; revision: string; photos: string[] };
const blank = (): Product => ({
  id: 'artwork-' + crypto.randomUUID().slice(0, 8),
  designId: 'design-' + crypto.randomUUID().slice(0, 8),
  designName: '',
  designAr: '',
  name: '',
  ar: '',
  price: 0,
  heightCm: 20,
  category: 'obsidian',
  colour: { id: 'new-colour', name: '', ar: '', hex: '#252525' },
  image: '',
  gallery: [],
  description: '',
  arDescription: '',
});
export function CatalogueEditor() {
  const editorRef = useRef<HTMLElement>(null);
  const [catalogue, setCatalogue] = useState<Catalogue>({ entries: [], revision: '', photos: [] }),
    [draft, setDraft] = useState<Product | null>(null),
    [query, setQuery] = useState(''),
    [photoQuery, setPhotoQuery] = useState(''),
    [showArchived, setShowArchived] = useState(false),
    [initialStock, setInitialStock] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [authorized, setAuthorized] = useState(true),
    [loading, setLoading] = useState(true);
  const isNew = !!draft && !catalogue.entries.some((p) => p.id === draft.id);
  async function load() {
    try {
      const r = await fetch('/api/studio/catalogue', { cache: 'no-store' }),
        d = await r.json();
      if (r.status === 401) {
        setAuthorized(false);
        return;
      }
      if (!r.ok) throw new Error(d.error);
      setCatalogue(d);
      setAuthorized(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load items.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.scrollIntoView({ block: 'start', behavior: 'instant' });
    editor.focus({ preventScroll: true });
  }, [draft?.id]);
  function start(product?: Product, colour = false) {
    const next = product ? structuredClone(product) : blank();
    if (colour) {
      next.id = 'artwork-' + crypto.randomUUID().slice(0, 8);
      next.archived = false;
      next.colour = { id: 'new-colour', name: '', ar: '', hex: '#252525' };
      next.name = '';
      next.ar = '';
      next.image = '';
      next.gallery = [];
    }
    setDraft(next);
    setInitialStock(0);
    setPhotoQuery('');
    setError('');
    setNotice('');
  }
  function field<K extends keyof Product>(key: K, value: Product[K]) {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
  }
  function colourField(key: 'name' | 'ar' | 'hex', value: string) {
    setDraft((d) =>
      d
        ? {
            ...d,
            colour: {
              ...d.colour!,
              [key]: value,
              ...(isNew && key === 'name'
                ? {
                    id:
                      value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                        .slice(0, 40) || 'new-colour',
                  }
                : {}),
            },
            ...(isNew && (key === 'name' || key === 'ar')
              ? {
                  [key === 'name' ? 'name' : 'ar']: [
                    key === 'name' ? d.designName : d.designAr,
                    value,
                    `${d.heightCm} ${key === 'name' ? 'cm' : 'سم'}`,
                  ].join(' · '),
                }
              : {}),
          }
        : d,
    );
  }
  async function save(product: Product, action: 'save' | 'archive' | 'restore') {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/studio/catalogue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ product, action, revision: catalogue.revision, initialStock }),
        }),
        d = await r.json();
      if (!r.ok) {
        if (r.status === 409) await load();
        throw new Error(d.error);
      }
      setCatalogue((c) => ({ ...c, entries: d.entries, revision: d.revision }));
      setDraft(null);
      setNotice(
        action === 'archive'
          ? 'Item removed from sale. Past orders keep their saved details.'
          : action === 'restore'
            ? 'Item restored to the shop.'
            : 'Item saved. Customers will see it when they refresh the shop.',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save.');
    } finally {
      setBusy(false);
    }
  }
  const visible = catalogue.entries.filter(
    (p) =>
      (showArchived || !p.archived) &&
      [p.name, p.ar, p.designName, p.colour?.name, p.heightCm]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const photos = draft ? [draft.image, ...(draft.gallery || [])].filter(Boolean) : [];
  function choosePhoto(photo: string) {
    if (!draft) return;
    const next = photos.includes(photo) ? photos.filter((p) => p !== photo) : [...photos, photo];
    setDraft({ ...draft, image: next[0] || '', gallery: next.slice(1) });
  }
  return (
    <main className="service-page admin-service">
      <div className="service-heading">
        <Brand />
        <Link href="/studio">← Store Studio</Link>
      </div>
      <p className="eyebrow">Store Studio</p>
      <h1>Manage your collection</h1>
      <p className="service-intro">
        Add artwork, edit names and prices, create colours, and choose matching photos. Removed
        items remain in past orders.
      </p>
      {!authorized ? (
        <Link className="button" href="/studio">
          Sign in to Store Studio
        </Link>
      ) : loading ? (
        <p>Loading your collection…</p>
      ) : (
        <>
          <div className="service-toolbar">
            <input
              placeholder="Search items, colours or sizes"
              aria-label="Search catalogue"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
              />
              Show removed items
            </label>
            <button className="button secondary" onClick={() => void load()}>
              Refresh
            </button>
            <button type="button" className="button" disabled={busy} onClick={() => start()}>
              + Add item
            </button>
          </div>
          {!draft && (
            <div className="catalogue-list">
              {visible.map((p) => (
                <article className="catalogue-row" key={p.id}>
                  <img src={p.image} alt={p.name} loading="lazy" />
                  <div>
                    <h3>{p.name}</h3>
                    <p>
                      {p.colour?.name}
                      {p.heightCm ? ' · ' + p.heightCm + ' cm' : ''} · EGP {money(p.price)}
                    </p>
                    {p.archived && <span className="ticket-status">Removed from sale</span>}
                  </div>
                  <div className="catalogue-row-actions">
                    <button disabled={busy} className="button secondary" onClick={() => start(p)}>
                      Edit name & price
                    </button>
                    {p.category !== 'incense' && !p.archived && (
                      <button
                        disabled={busy}
                        className="button secondary"
                        onClick={() => start(p, true)}
                      >
                        + Add colour
                      </button>
                    )}
                    {p.archived ? (
                      <button
                        disabled={busy}
                        className="button secondary"
                        onClick={() => void save(p, 'restore')}
                      >
                        Restore item
                      </button>
                    ) : (
                      p.id !== 'incense-10' && (
                        <button
                          disabled={busy}
                          className="button secondary"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remove ${p.name} from sale? Past orders will keep this item.`,
                              )
                            )
                              void save(p, 'archive');
                          }}
                        >
                          Remove item
                        </button>
                      )
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
          {draft && (
            <section
              ref={editorRef}
              tabIndex={-1}
              className="catalogue-edit"
              aria-label={isNew ? 'Add item' : 'Edit item'}
            >
              <div className="service-heading">
                <h2>{isNew ? 'Add to your collection' : 'Edit item'}</h2>
                <button className="button secondary" onClick={() => setDraft(null)} disabled={busy}>
                  Close editor
                </button>
              </div>
              <form
                className="service-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.image) {
                    setError('Choose at least one matching photo.');
                    return;
                  }
                  void save(draft, 'save');
                }}
              >
                {isNew && (
                  <label>
                    Design
                    <select
                      value={
                        catalogue.entries.some((p) => p.designId === draft.designId)
                          ? draft.designId
                          : 'new'
                      }
                      onChange={(e) => {
                        const source = catalogue.entries.find((p) => p.designId === e.target.value);
                        if (source) start(source, true);
                        else start();
                      }}
                    >
                      <option value="new">New design</option>
                      {[
                        ...new Map(
                          catalogue.entries
                            .filter((p) => p.designId && !p.archived)
                            .map((p) => [p.designId, p]),
                        ).values(),
                      ].map((p) => (
                        <option key={p.designId} value={p.designId}>
                          {p.designName}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="editor-fields">
                  <label>
                    Item name (English)
                    <input
                      value={draft.name}
                      onChange={(e) => field('name', e.target.value)}
                      minLength={2}
                      maxLength={160}
                      required
                    />
                  </label>
                  <label>
                    Item name (Arabic)
                    <input
                      dir="rtl"
                      value={draft.ar}
                      onChange={(e) => field('ar', e.target.value)}
                      minLength={2}
                      maxLength={160}
                      required
                    />
                  </label>
                  {draft.category !== 'incense' && (
                    <>
                      <label>
                        Design name (English)
                        <input
                          value={draft.designName || ''}
                          onChange={(e) => field('designName', e.target.value)}
                          minLength={2}
                          maxLength={100}
                          required
                        />
                      </label>
                      <label>
                        Design name (Arabic)
                        <input
                          dir="rtl"
                          value={draft.designAr || ''}
                          onChange={(e) => field('designAr', e.target.value)}
                          minLength={2}
                          maxLength={100}
                          required
                        />
                      </label>
                      <label>
                        Colour name (English)
                        <input
                          value={draft.colour?.name || ''}
                          onChange={(e) => colourField('name', e.target.value)}
                          maxLength={50}
                          required
                        />
                      </label>
                      <label>
                        Colour name (Arabic)
                        <input
                          dir="rtl"
                          value={draft.colour?.ar || ''}
                          onChange={(e) => colourField('ar', e.target.value)}
                          maxLength={50}
                          required
                        />
                      </label>
                      <label>
                        Colour swatch
                        <input
                          type="color"
                          value={draft.colour?.hex || '#252525'}
                          onChange={(e) => colourField('hex', e.target.value)}
                        />
                      </label>
                      <label>
                        Height (cm)
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          step="0.1"
                          value={draft.heightCm || ''}
                          onChange={(e) => field('heightCm', Number(e.target.value))}
                          required
                        />
                      </label>
                      <label>
                        Photographed height (optional)
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          step="0.1"
                          value={draft.photoHeightCm || ''}
                          onChange={(e) =>
                            field(
                              'photoHeightCm',
                              e.target.value ? Number(e.target.value) : undefined,
                            )
                          }
                        />
                      </label>
                    </>
                  )}
                  <label>
                    Price (EGP)
                    <input
                      type="number"
                      min="0.01"
                      max={100000}
                      step="0.01"
                      value={draft.price || ''}
                      onChange={(e) => field('price', Number(e.target.value))}
                      required
                    />
                  </label>
                  {isNew && (
                    <label>
                      Initial stock
                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={initialStock}
                        onChange={(e) => setInitialStock(Number(e.target.value))}
                        required
                      />
                    </label>
                  )}
                  <label>
                    Collection
                    <select
                      value={draft.category}
                      onChange={(e) => field('category', e.target.value as Product['category'])}
                    >
                      <option value="obsidian">Obsidian</option>
                      <option value="gilded">Gilded</option>
                      <option value="ruby">Ruby</option>
                      <option value="sets">Sets</option>
                      {draft.category === 'incense' && <option value="incense">Incense</option>}
                    </select>
                  </label>
                  <label>
                    Short label (optional)
                    <input
                      maxLength={60}
                      value={draft.tag || ''}
                      onChange={(e) => field('tag', e.target.value || undefined)}
                    />
                  </label>
                </div>
                <p className="muted">
                  Changing a price applies to every colour of this design at the same size. Current
                  order totals stay as originally placed. Update stock in the Inventory tab.
                </p>
                <label>
                  Description (English)
                  <textarea
                    rows={6}
                    minLength={20}
                    maxLength={3000}
                    value={draft.description}
                    onChange={(e) => field('description', e.target.value)}
                    required
                  />
                </label>
                <label>
                  Description (Arabic)
                  <textarea
                    rows={6}
                    dir="rtl"
                    minLength={20}
                    maxLength={3000}
                    value={draft.arDescription}
                    onChange={(e) => field('arDescription', e.target.value)}
                    required
                  />
                </label>
                <div className="service-heading">
                  <h3>Choose matching photos</h3>
                  <span>{photos.length} selected</span>
                </div>
                <p className="muted">
                  Choose the exact finish shown. The first selected photo is the main picture. Click
                  a selected photo to remove it; select it again to place it last.
                </p>
                {!!photos.length && (
                  <div className="selected-photos">
                    {photos.map((photo, i) => (
                      <button
                        type="button"
                        key={photo}
                        onClick={() => choosePhoto(photo)}
                        aria-label={'Remove selected photo ' + (i + 1)}
                      >
                        <img src={photo} alt={'Selected photo ' + (i + 1)} />
                        <span>{i === 0 ? 'Main photo' : i + 1}</span>
                      </button>
                    ))}
                  </div>
                )}
                <input
                  aria-label="Search photo library"
                  placeholder="Search photos: pineapple, cascade, black, red…"
                  value={photoQuery}
                  onChange={(e) => setPhotoQuery(e.target.value)}
                />
                <div className="photo-library">
                  {catalogue.photos
                    .filter((p) => p.includes(photoQuery.trim().toLowerCase()))
                    .map((photo) => (
                      <button
                        type="button"
                        key={photo}
                        className={photos.includes(photo) ? 'selected' : ''}
                        aria-pressed={photos.includes(photo)}
                        onClick={() => choosePhoto(photo)}
                      >
                        <img
                          src={photo}
                          alt={photo.split('/').at(-1)!.replaceAll('-', ' ')}
                          loading="lazy"
                        />
                        <span>{photo.split('/').at(-1)}</span>
                      </button>
                    ))}
                </div>
                <div className="service-heading">
                  <button className="button" disabled={busy}>
                    {busy ? 'Saving…' : 'Save item'}
                  </button>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setDraft(null)}
                    disabled={busy}
                  >
                    Cancel edits
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}
      <p className="form-error" role="alert">
        {error}
      </p>
      <p className="service-notice" role="status">
        {notice}
      </p>
      <p>
        <a href="/">Open refreshed shop →</a>
      </p>
    </main>
  );
}
