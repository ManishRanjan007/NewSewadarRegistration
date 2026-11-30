import { useState } from 'react';
import { PrintForm } from '../components/PrintForm';
import { AttachmentField, AttachmentListField } from '../components/AttachmentField';
import { RadioGroup, Section, SelectField, TextArea, TextField } from '../components/Fields';
import { SignatureField } from '../components/SignatureField';
import { findCentre, hasSponsorDetails, MIN_KNOWN_MONTHS, type Approval, type Attachment, type Badge, type DocKey, type Review, type Sponsor } from '../types';
import { DEPARTMENTS, type StepProps } from '../workflow';

export function SponsorStep({ app, update, readOnly: ro }: StepProps) {
  const s = app.sponsor;
  const partial = !!s.relocated && hasSponsorDetails(s);
  const req = !s.relocated || partial;
  const set =
    <K extends keyof Sponsor>(k: K) =>
    (v: Sponsor[K]) =>
      update((d) => {
        d.sponsor[k] = v;
      });
  return (
    <Section title="Sponsor details">
      <div className="field wide">
        <label className="radio">
          <input type="checkbox" checked={!!s.relocated} disabled={ro} onChange={(e) => set('relocated')(e.target.checked)} /> <strong>Relocated</strong> (sewadar moved from another centre – NOC requested)
        </label>
        <small className="hint">
          {s.relocated
            ? partial
              ? 'Relocated: you have started entering sponsor details, so all of them (including the signature) are now required — or clear them all.'
              : 'Relocated: sponsor details are optional, but if you enter any you must fill all of them. Attach the NOC under Additional documents when received.'
            : 'Tick if the sewadar has moved from another centre/city; sponsor details then become optional (all or none).'}
        </small>
        {partial && !ro && (
          <div>
            <button
              type="button"
              className="btn small"
              onClick={() =>
                update((d) => {
                  Object.assign(d.sponsor, { name: '', department: '', badgeNo: '', relationship: '', initiated: '', knownSinceValue: '', knownSinceUnit: '', signature: undefined });
                })
              }
            >
              Clear sponsor details
            </button>
          </div>
        )}
      </div>
      {s.relocated && (
        <TextArea
          label="Details"
          wide
          required
          value={s.relocatedDetails}
          onChange={set('relocatedDetails')}
          readOnly={ro}
          placeholder="e.g. previous centre/city, old badge no., department, NOC requested on…"
        />
      )}
      <TextField label="Name of the sponsor" required={req} value={s.name} onChange={set('name')} readOnly={ro} />
      <TextField label="Department" required={req} value={s.department} onChange={set('department')} readOnly={ro} />
      <TextField
        label="Badge no."
        required={req}
        value={s.badgeNo}
        onChange={(v) => set('badgeNo')(v.toUpperCase().replace(/\s/g, ''))}
        readOnly={ro}
        maxLength={5}
        placeholder="M1234 / F1234"
        hint="M (male) or F (female) followed by 4 digits"
      />
      <TextField label="Relationship with applicant" required={req} value={s.relationship} onChange={set('relationship')} readOnly={ro} />
      <RadioGroup name="sp-init" label="Initiated" required={req} value={s.initiated} options={['Yes', 'No'] as const} onChange={set('initiated')} readOnly={ro} />
      <div className="field">
        <span className="field-label">
          Known since{req && <span className="req">*</span>}
        </span>
        <div className="known-since">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="e.g. 2"
            aria-label="Known since (number)"
            value={s.knownSinceValue}
            disabled={ro}
            onChange={(e) => set('knownSinceValue')(e.target.value.replace(/\D/g, ''))}
          />
          <select aria-label="Known since (months or years)" value={s.knownSinceUnit} disabled={ro} onChange={(e) => set('knownSinceUnit')(e.target.value as Sponsor['knownSinceUnit'])}>
            <option value="">-- Select --</option>
            <option value="Months">Months</option>
            <option value="Years">Years</option>
          </select>
        </div>
        <small className="hint">Minimum {MIN_KNOWN_MONTHS} months</small>
      </div>
      <SignatureField label="Signature of sponsor" required={req} value={s.signature} onChange={set('signature')} readOnly={ro} />
    </Section>
  );
}

export function DocumentsStep({ app, update, readOnly: ro }: StepProps) {
  const d = app.documents;
  const set = (k: Exclude<DocKey, 'additional'>) => (v: Attachment | undefined) =>
    update((x) => {
      x.documents[k] = v;
    });
  const comment = (k: DocKey) => ({
    comment: d.comments?.[k],
    onCommentChange: (v: string) =>
      update((x) => {
        x.documents.comments = { ...x.documents.comments, [k]: v };
      }),
  });
  return (
    <Section title="Documents submitted by sewadar">
      <AttachmentField label="Passport size photo (submitted)" required value={d.passportPhoto} onChange={set('passportPhoto')} readOnly={ro} hint="Scan / photograph the colour photo (2.5 x 3.5)" {...comment('passportPhoto')} />
      <AttachmentField label="Photo ID proof (Aadhaar etc.)" required allowPdf value={d.idProof} onChange={set('idProof')} readOnly={ro} {...comment('idProof')} />
      <AttachmentField label="Residential address proof" required allowPdf value={d.addressProof} onChange={set('addressProof')} readOnly={ro} {...comment('addressProof')} />
      <AttachmentField label="Current Photo" required facing="user" value={d.livePhoto} onChange={set('livePhoto')} readOnly={ro} hint="Take a passport-style photo of the sewadar now, or upload one" {...comment('livePhoto')} />
      <AttachmentListField
        label="Additional documents (optional)"
        value={d.additional}
        onChange={(v) => update((x) => { x.documents.additional = v; })}
        readOnly={ro}
        hint="e.g. NOC (for relocated sewadars), previous badge, other certificates. Images or PDF, multiple allowed."
        {...comment('additional')}
      />
    </Section>
  );
}

export function ReviewStep({ app, update, readOnly: ro, template }: StepProps) {
  const r = app.review;
  const set =
    <K extends keyof Review>(k: K) =>
    (v: Review[K]) =>
      update((d) => {
        d.review[k] = v;
      });
  const centre = findCentre(template, app.badge.centre);
  const hodNames = centre.hods.map((h) => h.name).filter(Boolean);
  if (r.hodName && !hodNames.includes(r.hodName)) hodNames.push(r.hodName);
  const savedSig = centre.hods.find((h) => h.name === r.hodName)?.signature;
  const setHod = (name: string) =>
    update((d) => {
      d.review.hodName = name;
      // A saved signature belongs to the previous HOD.
      if (d.review.signature?.saved) d.review.signature = undefined;
    });
  return (
    <>
      <details className="summary-details" open={!ro}>
        <summary>📋 Application form, signatures & documents</summary>
        <div className="form-preview">
          <PrintForm app={app} template={template} review />
        </div>
      </details>
      <Section title="For office use only - Sewa Samiti review">
        <TextField
          label="Form No."
          required
          inputMode="numeric"
          value={app.formNo ? String(app.formNo) : ''}
          onChange={(v) => update((d) => void (d.formNo = Number(v.replace(/\D/g, ''))))}
          readOnly={ro}
          hint="Change only if it must match a different paper form number. Must be unique."
        />
        <TextArea label="Documents received" wide value={r.documentsReceived} onChange={set('documentsReceived')} readOnly={ro} rows={2} />
        <TextArea label="Remarks (if any)" wide value={r.remarks} onChange={set('remarks')} readOnly={ro} rows={2} />
        <TextField label="Department allotted" required value={r.departmentAllotted} onChange={set('departmentAllotted')} readOnly={ro} suggestions={DEPARTMENTS} hint="Pick from the list or type a department" />
        {centre.hods.length ? (
          <SelectField label="HOD Sewa Samiti" required value={r.hodName} options={hodNames} onChange={setHod} readOnly={ro} hint="List managed in Settings → Template" />
        ) : (
          <TextField label="HOD Sewa Samiti" required value={r.hodName} onChange={setHod} readOnly={ro} hint="Add HODs in Settings → Template to pick from a list" />
        )}
        <SignatureField label="Signature of HOD Sewa Samiti" value={r.signature} onChange={set('signature')} readOnly={ro} saved={savedSig} />
      </Section>
    </>
  );
}

export function BadgeStep({ app, update, readOnly: ro, template }: StepProps) {
  const b = app.badge;
  const set =
    <K extends keyof Badge>(k: K) =>
    (v: Badge[K]) =>
      update((d) => {
        d.badge[k] = v;
        d.badge.enteredAt = new Date().toISOString();
      });
  const centres = template.centres.map((c) => c.name);
  if (b.centre && !centres.includes(b.centre)) centres.push(b.centre);
  return (
    <Section title="Badge details (after entry in the main sewadar system)">
      <TextField
        label="Badge no."
        required
        value={b.badgeNo}
        onChange={(v) => set('badgeNo')(v.toUpperCase().replace(/\s/g, ''))}
        readOnly={ro}
        maxLength={5}
        placeholder={app.applicant.gender === 'Female' ? 'F1234' : 'M1234'}
        hint="M (male) or F (female) followed by 4 digits"
      />
      <TextField label="Area" required value={b.area} onChange={set('area')} readOnly={ro} />
      <SelectField
        label="Centre"
        required
        value={b.centre}
        options={centres}
        onChange={(name) =>
          update((d) => {
            // Follow the new centre's default area unless it was changed by hand.
            if (!d.badge.area || d.badge.area === findCentre(template, d.badge.centre).area) d.badge.area = findCentre(template, name).area;
            d.badge.centre = name;
            d.badge.enteredAt = new Date().toISOString();
          })
        }
        readOnly={ro}
        hint="Centres are managed in Settings → Template"
      />
      <TextField label="Entered by" required value={b.enteredBy} onChange={set('enteredBy')} readOnly={ro} />
    </Section>
  );
}

export function ApprovalStep({ app, update, readOnly: ro, template }: StepProps) {
  const a = app.approval;
  const [reviewing, setReviewing] = useState(false);
  const set =
    <K extends keyof Approval>(k: K) =>
    (v: Approval[K]) =>
      update((d) => {
        d.approval[k] = v;
      });
  const centre = findCentre(template, app.badge.centre);
  const savedSig = centre.signatory.name && centre.signatory.name === a.signatoryName ? centre.signatory.signature : undefined;
  const setSignatory = (name: string) =>
    update((d) => {
      d.approval.signatoryName = name;
      if (d.approval.signature?.saved) d.approval.signature = undefined;
    });
  return (
    <>
      <div className={`banner ${a.reviewed ? 'ok' : 'warn'} row spread`}>
        <span>{a.reviewed ? '✅ Application reviewed by the Authorized Signatory.' : '⚠ Review all details and documents before signing.'}</span>
        <button type="button" className="btn primary" onClick={() => setReviewing(true)}>
          🔍 Review application
        </button>
      </div>
      {reviewing && (
        <div className="modal-backdrop" onClick={() => setReviewing(false)}>
          <div className="modal review-modal" onClick={(e) => e.stopPropagation()}>
            <div className="row spread">
              <strong>Review application — Form No. {app.formNo}</strong>
              <button type="button" className="btn small" onClick={() => setReviewing(false)}>✕ Close</button>
            </div>
            <div className="review-body">
              <PrintForm app={app} template={template} review />
            </div>
            <div className="row">
              {!ro && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    set('reviewed')(true);
                    setReviewing(false);
                  }}
                >
                  ✔ Mark as reviewed
                </button>
              )}
              <button type="button" className="btn" onClick={() => setReviewing(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      <Section title={`Authorized Signatory, ${centre.name}`}>
        <TextField label="Authorized Signatory" required value={a.signatoryName} onChange={setSignatory} readOnly={ro} suggestions={centre.signatory.name ? [centre.signatory.name] : undefined} />
        <TextArea label="Remarks" wide value={a.remarks} onChange={set('remarks')} readOnly={ro} rows={2} />
        <SignatureField label="Signature of Authorized Signatory" value={a.signature} onChange={set('signature')} readOnly={ro} saved={savedSig} />
      </Section>
    </>
  );
}
