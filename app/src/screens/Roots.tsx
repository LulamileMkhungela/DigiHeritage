import { useState } from 'react';
import { useApp } from '../state/store';
import { back, go } from '../router';
import type { Person } from '../types';
import { KIND_INFO } from '../components/meta';
import { uid } from '../lib/ids';
import { bump } from '../lib/progress';
import { childrenOf, createsCycle, generations, removePerson } from '../lib/roots';
import { canLeaveDevice, createPack } from '../lib/pack';
import { shareOrDownload } from '../lib/share';

const GEN_LABEL = ['Eldest known generation'];

function PersonForm({ initial, people, onSave, onCancel }: { initial?: Partial<Person>; people: Person[]; onSave: (p: Omit<Person, 'id' | 'itemIds'>) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [isibongo, setIsibongo] = useState(initial?.isibongo ?? '');
  const [praises, setPraises] = useState(initial?.praises ?? '');
  const [born, setBorn] = useState(initial?.born ?? '');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [parents, setParents] = useState<string[]>(initial?.parents ?? []);
  const candidates = people.filter((p) => p.id !== initial?.id && !(initial?.id && createsCycle(people, initial.id, p.id)));
  return (
    <section className="card form">
      <h3>{initial?.id ? 'Edit person' : 'Add a person'}</h3>
      <label>Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gogo Nomsa" maxLength={80} /></label>
      <div className="grid2">
        <label>Clan name / isibongo<input className="input" value={isibongo} onChange={(e) => setIsibongo(e.target.value)} placeholder="e.g. Mkhize" maxLength={60} /></label>
        <label>Born<input className="input" value={born} onChange={(e) => setBorn(e.target.value)} placeholder="e.g. 1948" maxLength={30} /></label>
      </div>
      <label>Place<input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Village, town or region" maxLength={80} /></label>
      <label>Clan praises <span className="muted small">(e.g. izithakazelo)</span><textarea className="input" rows={2} value={praises} onChange={(e) => setPraises(e.target.value)} /></label>
      <label>Notes<textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Stories, occupation, nicknames…" /></label>
      {candidates.length > 0 && (
        <div>
          <p className="small"><b>Parents</b> <span className="muted">(choose up to 2)</span></p>
          <div className="chip-row">
            {candidates.map((c) => {
              const on = parents.includes(c.id);
              return (
                <button key={c.id} type="button" className={`chip ${on ? 'on' : ''}`} disabled={!on && parents.length >= 2} onClick={() => setParents((ps) => (on ? ps.filter((x) => x !== c.id) : [...ps, c.id]))}>
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="row gap">
        <button className="btn primary" disabled={!name.trim()} onClick={() => onSave({ name: name.trim(), isibongo: isibongo.trim() || undefined, praises: praises.trim() || undefined, born: born.trim() || undefined, place: place.trim() || undefined, notes: notes.trim() || undefined, parents })}>Save</button>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}

export default function Roots({ id }: { id?: string }) {
  const { profile, roots, saveRoots, items, award, toast } = useApp();
  const [mode, setMode] = useState<'view' | 'add' | 'edit'>('view');
  const [preset, setPreset] = useState<Partial<Person>>();
  const [linkId, setLinkId] = useState('');
  if (!profile) return null;

  const person = id ? roots.find((p) => p.id === id) : undefined;

  const add = async (data: Omit<Person, 'id' | 'itemIds'>, childOf?: string) => {
    const p: Person = { ...data, id: uid('person'), itemIds: [] };
    let list = [...roots, p];
    if (childOf) list = list.map((x) => (x.id === childOf && x.parents.length < 2 && !createsCycle(list, childOf, p.id) ? { ...x, parents: [...x.parents, p.id] } : x));
    await saveRoots(list);
    award(10, 'Family tree grown', (pr) => bump({ ...pr, counters: { ...pr.counters, rootsPeople: (pr.counters.rootsPeople ?? 0) + 1 } }, 'roots'));
    setMode('view');
    setPreset(undefined);
    go(`roots/${p.id}`);
  };

  const shareTree = async () => {
    const linked = items.filter((i) => roots.some((p) => p.itemIds.includes(i.id)) && canLeaveDevice(i.access, 'peer', true));
    const { pack } = await createPack(linked, profile, { allowFamily: true, roots, note: 'Family tree' });
    const res = await shareOrDownload(pack);
    if (res !== 'cancelled') toast(`Family tree shared (${roots.length} people, ${pack.items.length} recordings)`, '🌳');
  };

  // ------------------------------------------------------------ person view
  if (person) {
    const parents = roots.filter((p) => person.parents.includes(p.id));
    const kids = childrenOf(roots, person.id);
    const linked = items.filter((i) => person.itemIds.includes(i.id) || i.personId === person.id);
    const linkable = items.filter((i) => !linked.includes(i) && i.origin !== 'seed');
    if (mode === 'edit') {
      return (
        <div className="stack">
          <PersonForm initial={person} people={roots} onCancel={() => setMode('view')} onSave={async (d) => { await saveRoots(roots.map((p) => (p.id === person.id ? { ...p, ...d } : p))); setMode('view'); }} />
        </div>
      );
    }
    if (mode === 'add') {
      return (
        <div className="stack">
          <PersonForm initial={preset} people={roots} onCancel={() => setMode('view')} onSave={(d) => add(d, preset?.parents?.length ? undefined : person.id)} />
        </div>
      );
    }
    return (
      <div className="stack">
        <button className="btn ghost self-start" onClick={() => go('roots')}>‹ Family tree</button>
        <section className="card">
          <p className="eyebrow">👪 Family · stays on this phone</p>
          <h1>{person.name}</h1>
          <p className="muted">{[person.isibongo && `Clan: ${person.isibongo}`, person.born && `Born ${person.born}`, person.place].filter(Boolean).join(' · ')}</p>
          {person.praises && <blockquote className="praises">{person.praises}</blockquote>}
          {person.notes && <p className="pre">{person.notes}</p>}
          <div className="row gap wrap">
            <button className="btn" onClick={() => setMode('edit')}>✏️ Edit</button>
            <button className="btn ghost danger" onClick={async () => { if (confirm(`Remove ${person.name} from the tree? Recordings are kept.`)) { await saveRoots(removePerson(roots, person.id)); go('roots'); } }}>Remove</button>
          </div>
        </section>
        <section className="card">
          <h3>Family</h3>
          <p className="small"><b>Parents:</b> {parents.length ? parents.map((p) => <button key={p.id} className="link" onClick={() => go(`roots/${p.id}`)}>{p.name}</button>) : <span className="muted">not added</span>}</p>
          <p className="small"><b>Children:</b> {kids.length ? kids.map((p) => <button key={p.id} className="link" onClick={() => go(`roots/${p.id}`)}>{p.name}</button>) : <span className="muted">none added</span>}</p>
          <div className="row gap wrap">
            {person.parents.length < 2 && <button className="btn" onClick={() => { setPreset({}); setMode('add'); }}>+ Add a parent</button>}
            <button className="btn" onClick={() => { setPreset({ parents: [person.id], isibongo: person.isibongo }); setMode('add'); }}>+ Add a child</button>
          </div>
        </section>
        <section className="card">
          <h3>Voices & memories ({linked.length})</h3>
          {linked.length === 0 && <p className="small muted">Nothing linked yet. Record their story while you can.</p>}
          <ul className="list">
            {linked.map((i) => <li key={i.id}><button className="link" onClick={() => go(`item/${i.id}`)}>{KIND_INFO[i.kind].emoji} {i.title}</button></li>)}
          </ul>
          <div className="row gap wrap">
            <button className="btn primary" onClick={() => go(`contribute?kind=oral-history&interview=1&person=${encodeURIComponent(person.id)}`)}>🎤 Interview / record about {person.name.split(' ')[0]}</button>
          </div>
          {linkable.length > 0 && (
            <div className="row gap">
              <select className="input grow" value={linkId} onChange={(e) => setLinkId(e.target.value)} aria-label="Link an archive item">
                <option value="">Link an existing recording…</option>
                {linkable.map((i) => <option key={i.id} value={i.id}>{KIND_INFO[i.kind].emoji} {i.title}</option>)}
              </select>
              <button className="btn" disabled={!linkId} onClick={async () => { await saveRoots(roots.map((p) => (p.id === person.id ? { ...p, itemIds: [...p.itemIds, linkId] } : p))); setLinkId(''); }}>Link</button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------ tree view
  if (mode === 'add') {
    return (
      <div className="stack">
        <PersonForm people={roots} onCancel={() => setMode('view')} onSave={(d) => add(d)} />
      </div>
    );
  }

  const gens = generations(roots);
  const maxGen = Math.max(-1, ...gens.values());
  const rows = Array.from({ length: maxGen + 1 }, (_, g) => roots.filter((p) => gens.get(p.id) === g));
  const clans = Array.from(new Set(roots.map((p) => p.isibongo).filter(Boolean)));

  return (
    <div className="stack">
      <button className="btn ghost self-start" onClick={() => back('archive')}>‹ Back</button>
      <section className="card">
        <h1>🌳 Family Roots</h1>
        <p className="small muted">Map your family, its clan names and praises, and link each person to the voices and stories you’ve recorded. Your tree is <b>Family-only</b>: it stays on this phone and is shared only when you choose to send it to relatives. It is never uploaded to a server.</p>
        <div className="row gap wrap">
          <button className="btn primary" onClick={() => setMode('add')}>+ Add a person</button>
          {roots.length > 0 && <button className="btn" onClick={shareTree}>📲 Share tree with family</button>}
        </div>
        {clans.length > 0 && <p className="small">Clan names: {clans.map((c) => <span key={c} className="tag">{c}</span>)}</p>}
      </section>
      {roots.length === 0 ? (
        <section className="card center">
          <p className="big-emoji">👵🏾👴🏾</p>
          <p>Start with the oldest relative you know — a grandparent or great-grandparent — then add their children.</p>
        </section>
      ) : (
        <div className="tree">
          {rows.map((row, g) => (
            <div key={g} className="tree-gen">
              <p className="eyebrow">{GEN_LABEL[g] ?? `Generation ${g + 1}`}</p>
              <div className="tree-row">
                {row.map((p) => {
                  const n = items.filter((i) => p.itemIds.includes(i.id) || i.personId === p.id).length;
                  const parents = roots.filter((x) => p.parents.includes(x.id));
                  return (
                    <button key={p.id} className="person" onClick={() => go(`roots/${p.id}`)}>
                      <b>{p.name}</b>
                      {p.isibongo && <span className="small">{p.isibongo}</span>}
                      {p.born && <span className="small muted">b. {p.born}</span>}
                      {parents.length > 0 && <span className="small muted">child of {parents.map((x) => x.name.split(' ')[0]).join(' & ')}</span>}
                      {n > 0 && <span className="small">🎙️ {n}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
