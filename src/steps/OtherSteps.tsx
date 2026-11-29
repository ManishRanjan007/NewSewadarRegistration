import { useState } from 'react';
import { ApplicationSummary } from '../components/ApplicationSummary';
import { AttachmentField, AttachmentListField } from '../components/AttachmentField';
import { RadioGroup, Section, SelectField, TextArea, TextField } from '../components/Fields';
import { SignatureField } from '../components/SignatureField';
import { findCentre, type Approval, type Attachment, type Badge, type DocKey, type Review, type Sponsor } from '../types';
import { DEPARTMENTS, type StepProps } from '../workflow';

export function SponsorStep({ app, update, readOnly: ro }: StepProps) {
  const s = app.sponsor;
  const req = !s.transfer;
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
          <input type="checkbox" checked={!!s.transfer} disabled={ro} onChange={(e) => set('transfer')(e.target.checked)} /> <strong>Transfer</strong> (from another centre)
        </label>
        <small className="hint">{s.transfer ? 'Transfer: sponsor details are optional.' : 'Tick for transfers from another centre to make sponsor details optional.'}</small>
      </div>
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
      <TextField label="Known since (months / years)" required={req} placeholder="e.g. 5 years" value={s.knownSince} onChange={set('knownSince')} readOnly={ro} />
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
      <AttachmentField label="Current photo (taken at desk)" required cameraOnly facing="user" value={d.livePhoto} onChange={set('livePhoto')} readOnly={ro} hint="Take a passport-style photo of the sewadar now" {...comment('livePhoto')} />
      <AttachmentListField
        label="Additional documents (optional)"
        value={d.additional}
        onChange={(v) => update((x) => { x.documents.additional = v; })}
        readOnly={ro}
        hint="e.g. transfer letter, previous badge, other certificates. Images or PDF, multiple allowed."
        {...comment('additional')}
      />
    </Section>
  );
}

export function ReviewStep({ app, update, readOnly: ro }: StepProps) {
  const r = app.review;
  const set =
    <K extends keyof Review>(k: K) =>
    (v: Review[K]) =>
      update((d) => {
        d.review[k] = v;
      });
  return (
    <>
      <details className="summary-details" open={!ro}>
        <summary>📋 Application details, signatures & documents</summary>
        <ApplicationSummary app={app} upTo="Review" />
      </details>
      <Section title="For office use only - Sewa Samiti review">
        <TextArea label="Documents received" wide value={r.documentsReceived} onChange={set('documentsReceived')} readOnly={ro} rows={2} />
        <TextArea label="Remarks (if any)" wide value={r.remarks} onChange={set('remarks')} readOnly={ro} rows={2} />
        <TextField label="Department allotted" required value={r.departmentAllotted} onChange={set('departmentAllotted')} readOnly={ro} suggestions={DEPARTMENTS} hint="Pick from the list or type a department" />
        <TextField label="HOD Sewa Samiti" required value={r.hodName} onChange={set('hodName')} readOnly={ro} />
        <SignatureField label="Signature of HOD Sewa Samiti" value={r.signature} onChange={set('signature')} readOnly={ro} />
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
      <SelectField label="Centre" required value={b.centre} options={centres} onChange={set('centre')} readOnly={ro} hint="Centres are managed in Settings → Template" />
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
              <ApplicationSummary app={app} upTo="Approval" />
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
        <TextField label="Authorized Signatory" required value={a.signatoryName} onChange={set('signatoryName')} readOnly={ro} />
        <TextArea label="Remarks" wide value={a.remarks} onChange={set('remarks')} readOnly={ro} rows={2} />
        <SignatureField label="Signature of Authorized Signatory" value={a.signature} onChange={set('signature')} readOnly={ro} />
      </Section>
    </>
  );
}
