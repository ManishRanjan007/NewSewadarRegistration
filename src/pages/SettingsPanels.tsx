import { useEffect, useState } from 'react';
import { SignatureField } from '../components/SignatureField';
import { repo } from '../data';
import { DEFAULT_AREA, type CentreTemplate, type Signature, type Template } from '../types';

const cloneTemplate = (t: Template): Template => ({
  centres: t.centres.map((c) => ({ ...c, hods: c.hods.map((h) => ({ ...h })), signatory: { ...c.signatory } })),
});

const newCentre = (): CentreTemplate => ({ name: '', address: '', hods: [{ name: '' }], signatory: { name: '' }, area: DEFAULT_AREA });

const forEditing = (t: Template): Template => ({
  centres: cloneTemplate(t).centres.map((c) => (c.hods.length ? c : { ...c, hods: [{ name: '' }] })),
});

export function TemplatePanel() {
  const [t, setT] = useState<Template>();
  const [msg, setMsg] = useState('');

  useEffect(() => {
    repo.getTemplate().then((tpl) => setT(forEditing(tpl)));
  }, []);
  if (!t) return null;

  const edit = (mutate: (d: Template) => void) => {
    const d = cloneTemplate(t);
    mutate(d);
    setT(d);
    setMsg('');
  };

  const save = async () => {
    const centres = t.centres
      .map((c) => ({
        name: c.name.trim(),
        address: c.address.trim(),
        area: c.area.trim(),
        hods: c.hods.map((h) => ({ ...h, name: h.name.trim() })).filter((h) => h.name),
        signatory: { ...c.signatory, name: c.signatory.name.trim() },
      }))
      .filter((c) => c.name);
    if (!centres.length) return setMsg('Add at least one centre');
    const names = centres.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) return setMsg('Centre names must be unique');
    const next = { centres };
    await repo.saveTemplate(next);
    setT(forEditing(next));
    setMsg('Template saved. Applications will use these defaults.');
  };

  return (
    <fieldset className="section">
      <legend>Template</legend>
      <p className="muted">
        Each centre has its address (printed under “RADHA SOAMI SATSANG BEAS, &lt;CENTRE&gt;”), default Area, HOD Sewa Samiti list and Authorized
        Signatory. The first centre is the default for new applications; the first HOD is the default HOD. Saved signatures can be applied on
        the Sewa Samiti review and Final approval steps with one click.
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
            <label className="field" style={{ maxWidth: 200 }}>
              <span className="field-label">Area (default)</span>
              <input value={c.area} placeholder="e.g. B1" onChange={(e) => edit((d) => void (d.centres[i].area = e.target.value))} />
            </label>

            <span className="field-label">HOD Sewa Samiti</span>
            {c.hods.map((h, j) => (
              <div key={j} className="signer">
                <div className="signer-head">
                  <label className="field">
                    <span className="field-label">Name {j === 0 && <span className="status st-Completed">default</span>}</span>
                    <input value={h.name} onChange={(e) => edit((d) => void (d.centres[i].hods[j].name = e.target.value))} />
                  </label>
                  {j > 0 && (
                    <button type="button" className="btn small" onClick={() => edit((d) => d.centres[i].hods.unshift(...d.centres[i].hods.splice(j, 1)))}>
                      Make default
                    </button>
                  )}
                  <button type="button" className="btn small danger" onClick={() => edit((d) => void d.centres[i].hods.splice(j, 1))}>
                    Remove
                  </button>
                </div>
                <SignatureField
                  key={`${i}-${j}`}
                  label="Saved signature (optional)"
                  required={false}
                  collapsed
                  value={h.signature}
                  onChange={(s?: Signature) => edit((d) => void (d.centres[i].hods[j].signature = s))}
                />
              </div>
            ))}
            <div>
              <button type="button" className="btn small" onClick={() => edit((d) => void d.centres[i].hods.push({ name: '' }))}>
                + Add HOD
              </button>
            </div>

            <span className="field-label">Authorized Signatory</span>
            <div className="signer">
              <div className="signer-head">
                <label className="field">
                  <span className="field-label">Name</span>
                  <input value={c.signatory.name} onChange={(e) => edit((d) => void (d.centres[i].signatory.name = e.target.value))} />
                </label>
              </div>
              <SignatureField
                key={`${i}-sig`}
                label="Saved signature (optional)"
                required={false}
                collapsed
                value={c.signatory.signature}
                onChange={(s?: Signature) => edit((d) => void (d.centres[i].signatory.signature = s))}
              />
            </div>

            <div className="row">
              {i > 0 && (
                <button type="button" className="btn small" onClick={() => edit((d) => d.centres.unshift(...d.centres.splice(i, 1)))}>
                  Make default centre
                </button>
              )}
              <button type="button" className="btn small danger" disabled={t.centres.length === 1} onClick={() => edit((d) => void d.centres.splice(i, 1))}>
                Remove centre
              </button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn small" onClick={() => edit((d) => void d.centres.push(newCentre()))}>
        + Add centre
      </button>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="btn primary" onClick={save}>Save template</button>
        {msg && <span className="muted">{msg}</span>}
      </div>
    </fieldset>
  );
}
