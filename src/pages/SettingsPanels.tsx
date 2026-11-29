import { useEffect, useState } from 'react';
import { repo } from '../data';
import type { Template } from '../types';

export function TemplatePanel() {
  const [t, setT] = useState<Template>();
  const [msg, setMsg] = useState('');

  useEffect(() => {
    repo.getTemplate().then(setT);
  }, []);
  if (!t) return null;

  const edit = (mutate: (d: Template) => void) => {
    const d: Template = { ...t, centres: t.centres.map((c) => ({ ...c })) };
    mutate(d);
    setT(d);
    setMsg('');
  };

  const save = async () => {
    const centres = t.centres.map((c) => ({ name: c.name.trim(), address: c.address.trim() })).filter((c) => c.name);
    if (!centres.length) return setMsg('Add at least one centre');
    const names = centres.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) return setMsg('Centre names must be unique');
    const next = { centres, hodName: t.hodName.trim(), signatoryName: t.signatoryName.trim(), area: t.area.trim() };
    await repo.saveTemplate(next);
    setT(next);
    setMsg('Template saved. New applications will use these defaults.');
  };

  return (
    <fieldset className="section">
      <legend>Template</legend>
      <p className="muted">
        Centres and their addresses (printed under “RADHA SOAMI SATSANG BEAS, &lt;CENTRE&gt;”). The first centre is the default for new applications.
      </p>
      <div className="centre-list">
        {t.centres.map((c, i) => (
          <div key={i} className="centre-item">
            <label className="field">
              <span className="field-label">Centre name {i === 0 && <span className="status st-Completed">default</span>}</span>
              <input value={c.name} placeholder="e.g. Bengaluru Centre" onChange={(e) => edit((d) => void (d.centres[i].name = e.target.value))} />
            </label>
            <label className="field">
              <span className="field-label">Address (one line per printed line)</span>
              <textarea rows={2} value={c.address} onChange={(e) => edit((d) => void (d.centres[i].address = e.target.value))} />
            </label>
            <div className="row">
              {i > 0 && (
                <button type="button" className="btn small" onClick={() => edit((d) => d.centres.unshift(...d.centres.splice(i, 1)))}>
                  Make default
                </button>
              )}
              <button type="button" className="btn small danger" disabled={t.centres.length === 1} onClick={() => edit((d) => void d.centres.splice(i, 1))}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn small" onClick={() => edit((d) => void d.centres.push({ name: '', address: '' }))}>
        + Add centre
      </button>

      <div className="grid" style={{ marginTop: 16 }}>
        <label className="field">
          <span className="field-label">HOD Sewa Samiti (default)</span>
          <input value={t.hodName} onChange={(e) => edit((d) => void (d.hodName = e.target.value))} />
        </label>
        <label className="field">
          <span className="field-label">Authorized Signatory (default)</span>
          <input value={t.signatoryName} onChange={(e) => edit((d) => void (d.signatoryName = e.target.value))} />
        </label>
        <label className="field">
          <span className="field-label">Area (default)</span>
          <input value={t.area} placeholder="e.g. B1" onChange={(e) => edit((d) => void (d.area = e.target.value))} />
        </label>
      </div>
      <div className="row">
        <button type="button" className="btn primary" onClick={save}>Save template</button>
        {msg && <span className="muted">{msg}</span>}
      </div>
    </fieldset>
  );
}
