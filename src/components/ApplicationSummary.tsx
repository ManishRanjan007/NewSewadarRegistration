import type { ReactNode } from 'react';
import { DOC_LABELS, formatAddress, formatKnownSince, fullName, STEPS, type Application, type Signature, type StepKey } from '../types';
import { DocButton } from './DocViewer';

const fmtDate = (d: string) => (d ? d.split('-').reverse().join('/') : '');
const fmtTime = (d?: string) => (d ? new Date(d).toLocaleString() : '');

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="summary-grid">
      {rows.map(([k, v]) => (
        <div key={k} className="summary-row">
          <dt>{k}</dt>
          <dd>{v || <span className="muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

function SignatureBox({ label, sig, name }: { label: string; sig?: Signature; name?: string }) {
  return (
    <div className="summary-sig">
      <div className="muted small">{label}</div>
      {sig ? <img src={sig.dataUrl} alt={label} /> : <div className="sig-missing">Not signed</div>}
      <div className="small">
        {name && <strong>{name}</strong>} {sig && <span className="muted">· {fmtTime(sig.signedAt)}</span>}
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="summary-block">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** Read-only view of every step completed before `upTo`. */
export function ApplicationSummary({ app, upTo }: { app: Application; upTo: StepKey }) {
  const show = (k: StepKey) => STEPS.findIndex((s) => s.key === k) < STEPS.findIndex((s) => s.key === upTo);
  const a = app.applicant;
  const s = app.sponsor;
  const d = app.documents;
  const medical = [a.medical.bp && 'BP', a.medical.diabetes && 'Sugar/Diabetes', a.medical.heartDisease && 'Heart disease', a.medical.asthma && 'Asthma', a.medical.epilepsy && 'Epilepsy/Fits', a.medical.others]
    .filter(Boolean)
    .join(', ');
  const photo = d.livePhoto ?? d.passportPhoto;

  return (
    <div className="summary">
      <div className="summary-head">
        {photo && <img className="summary-photo" src={photo.dataUrl} alt="" />}
        <div>
          <div className="form-no">Form No. {app.formNo}</div>
          <div className="summary-name">{fullName(a)}</div>
          <div className="muted small">
            {a.relationType} {a.relationName} · {a.gender} · DOB {fmtDate(a.dob)} · 📱 {a.mobile}
          </div>
        </div>
      </div>

      {show('Applicant') && (
        <Block title="1. Applicant details">
          <Rows
            rows={[
              ['Aadhaar no.', a.aadhaarNo],
              ['Married', a.married],
              ['Blood group', a.bloodGroup],
              ['Qualification', a.qualification],
              ['Occupation', a.occupation],
              ['Nature of work', a.natureOfWork],
              ['Residence address', formatAddress(a.residenceAddress)],
              ['Office address', formatAddress(a.officeAddress)],
              ['Residence landline', a.residenceLandline],
              ['Office landline', a.officeLandline],
              ['Email', a.email],
              ['Emergency contact person', a.emergencyContactPerson],
              ['Emergency contact no.', a.emergencyContactNo],
              ['Relationship', a.emergencyRelationship],
              ['Initiated (Naam Daan)', a.initiated === 'Yes' ? `Yes — ${fmtDate(a.initiatedOn)} ${a.placeOfInitiation ? `at ${a.placeOfInitiation}` : ''}` : a.initiated],
              ...(a.initiated === 'No' ? ([['Satsangi in family', a.familySatsangiDetails]] as [string, ReactNode][]) : []),
              ['Languages – to read/write', a.languagesReadWrite],
              ['Languages – to speak', a.languagesSpeak],
              ['Languages – to understand', a.languagesUnderstand],
              ['Previous sewa – Dept.', a.prevSewaDept],
              ['Previous sewa – Centre', a.prevSewaCentre],
              ['Previous sewa – Year', a.prevSewaYear],
              ['Medical ailments', medical || 'None'],
              ['Application date', fmtDate(a.applicationDate)],
            ]}
          />
          <SignatureBox label="Signature of applicant" sig={a.signature} name={fullName(a)} />
        </Block>
      )}

      {show('Sponsor') && (
        <Block title="2. Sponsor">
          <Rows
            rows={[
              ['Relocated (from another centre, NOC)', s.relocated ? 'Yes — sponsor details optional' : 'No'],
              ...(s.relocated ? ([['Relocation details', s.relocatedDetails]] as [string, ReactNode][]) : []),
              ['Name', s.name],
              ['Department', s.department],
              ['Badge no.', s.badgeNo],
              ['Relationship', s.relationship],
              ['Initiated', s.initiated],
              ['Known since', formatKnownSince(s)],
            ]}
          />
          <SignatureBox label="Signature of sponsor" sig={s.signature} name={s.name} />
        </Block>
      )}

      {show('Documents') && (
        <Block title="3. Documents">
          <div className="row">
            <DocButton label="Passport photo" attachment={d.passportPhoto} />
            <DocButton label="Photo ID proof" attachment={d.idProof} />
            <DocButton label="Address proof" attachment={d.addressProof} />
            <DocButton label="Current Photo" attachment={d.livePhoto} />
            {d.additional?.map((att, i) => (
              <DocButton key={i} label={`Additional ${i + 1}: ${att.name}`} attachment={att} />
            ))}
          </div>
          {DOC_LABELS.some(([k]) => d.comments?.[k]?.trim()) && (
            <Rows rows={DOC_LABELS.filter(([k]) => d.comments?.[k]?.trim()).map(([k, l]) => [`Comment – ${l}`, d.comments![k]])} />
          )}
        </Block>
      )}

      {show('Review') && (
        <Block title="4. Sewa Samiti review">
          <Rows
            rows={[
              ['Documents received', app.review.documentsReceived],
              ['Remarks', app.review.remarks],
              ['Department allotted', app.review.departmentAllotted],
            ]}
          />
          <SignatureBox label="HOD Sewa Samiti" sig={app.review.signature} name={app.review.hodName} />
        </Block>
      )}

      {show('Badge') && (
        <Block title="5. Badge">
          <Rows
            rows={[
              ['Badge no.', app.badge.badgeNo],
              ['Area', app.badge.area],
              ['Centre', app.badge.centre],
              ['Entered by', app.badge.enteredBy],
            ]}
          />
        </Block>
      )}
    </div>
  );
}
