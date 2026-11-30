import { useState, type ReactNode } from 'react';
import rssbLogo from '../assets/rssb-logo.jpg';
import { DocButton, DocViewer } from './DocViewer';
import { DOC_LABELS, findCentre, formatAddress, formatKnownSince, type Application, type Attachment, type DocKey, type Signature, type Template } from '../types';

const fmt = (d: string) => (d ? d.split('-').reverse().join('/') : '');
const yn = (v: string) => v || '—';

function F({ label, children, grow }: { label: string; children?: ReactNode; grow?: boolean }) {
  return (
    <span className={`pf${grow ? ' grow' : ''}`}>
      <span className="pl">{label}</span>
      <span className="pv">{children}</span>
    </span>
  );
}

const Sig = ({ s }: { s?: Signature }) => (s ? <img className="psig" src={s.dataUrl} alt="signature" /> : null);

/** Clickable thumbnail that opens the document in the viewer. */
function DocTile({ label, att, comment }: { label: string; att?: Attachment; comment?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`doc-tile${att ? '' : ' missing'}`}>
      <button type="button" className="doc-tile-thumb" disabled={!att} onClick={() => setOpen(true)} title={att ? `Open ${label}` : undefined}>
        {!att ? <span>Not provided</span> : att.type.startsWith('image/') ? <img src={att.dataUrl} alt={label} /> : <span className="doc-tile-pdf">📄 PDF<br /><small>{att.name}</small></span>}
      </button>
      <strong className="small">{label}</strong>
      {comment?.trim() && <span className="small muted">Comments: {comment}</span>}
      {open && att && <DocViewer title={label} attachment={att} onClose={() => setOpen(false)} />}
    </div>
  );
}

/**
 * The filled application in the original paper layout, followed by the attached documents.
 * `review` shows the documents as clickable tiles (for on-screen checking) instead of full-size printable images.
 */
export function PrintForm({ app, template, review }: { app: Application; template: Template; review?: boolean }) {
  const centre = findCentre(template, app.badge.centre);
  const a = app.applicant;
  const s = app.sponsor;
  const photo = app.documents.livePhoto ?? app.documents.passportPhoto;
  const med = [a.medical.bp && 'BP', a.medical.diabetes && 'Sugar/Diabetes', a.medical.heartDisease && 'Heart Disease', a.medical.asthma && 'Asthma', a.medical.epilepsy && 'Epilepsy/Fits', a.medical.others]
    .filter(Boolean)
    .join(', ');
  const docs = app.documents;
  const attachments: [string, Attachment | undefined, string | undefined][] = [
    ...DOC_LABELS.filter(([k]) => k !== 'additional').map(([k, l]): [string, Attachment | undefined, string | undefined] => [l, docs[k as Exclude<DocKey, 'additional'>], docs.comments?.[k]]),
    ...(docs.additional ?? []).map((att, i): [string, Attachment, undefined] => [`Additional document ${i + 1}`, att, undefined]),
  ];
  const additionalComment = docs.comments?.additional?.trim();

  return (
    <>
      <div className="paper">
        <div className="p-top">
          <div className="p-no">No.: <span>{app.formNo}</span></div>
          <F label="Centre">{app.badge.centre}</F>
          <div className="p-badge">
            <F label="Badge No.">{app.badge.badgeNo}</F>
            <F label="Area">{app.badge.area}</F>
          </div>
        </div>
        <div className="p-head">
          <img className="p-logo" src={rssbLogo} alt="RSSB" />
          <div className="p-title">RADHA SOAMI SATSANG BEAS, {centre.name.toUpperCase()}</div>
          {centre.address.split('\n').map((line, i) => (
            <div key={i}>{line}</div>
          ))}
          <div className="p-sub">APPLICATION FOR SEWA</div>
          <div className="p-photo">{photo ? <img src={photo.dataUrl} alt="" /> : <small>Passport size colour photograph</small>}</div>
        </div>

        <div className="p-row"><F label="Name (First)" grow>{a.firstName}</F><F label="Middle" grow>{a.middleName}</F><F label="Last" grow>{a.lastName}</F></div>
        <div className="p-row"><F label={a.relationType || 'S/O-D/O-W/O'} grow>{a.relationName}</F><F label="Aadhaar Card No." grow>{a.aadhaarNo}</F></div>
        <div className="p-row"><F label="Date of Birth">{fmt(a.dob)}</F><F label="Gender">{a.gender}</F><F label="Married">{yn(a.married)}</F><F label="Blood Group">{a.bloodGroup}</F></div>
        <div className="p-row"><F label="Qualification" grow>{a.qualification}</F><F label="Occupation" grow>{a.occupation}</F><F label="Nature of Work" grow>{a.natureOfWork}</F></div>
        <div className="p-row"><F label="Residence Address" grow>{formatAddress(a.residenceAddress)}</F><F label="Office Address" grow>{formatAddress(a.officeAddress)}</F></div>
        <div className="p-row"><F label="Residence Landline" grow>{a.residenceLandline}</F><F label="Office Landline" grow>{a.officeLandline}</F></div>
        <div className="p-row"><F label="Mobile" grow>{a.mobile}</F><F label="Personal Email ID" grow>{a.email}</F></div>
        <div className="p-row"><F label="Emergency Contact Person" grow>{a.emergencyContactPerson}</F><F label="Emergency Contact No." grow>{a.emergencyContactNo}</F><F label="Relationship">{a.emergencyRelationship}</F></div>
        <div className="p-row"><F label="Initiated (Naam Daan)">{yn(a.initiated)}</F><F label="Initiated On">{fmt(a.initiatedOn)}</F><F label="Place of Initiation" grow>{a.placeOfInitiation}</F></div>
        <div className="p-row"><F label="If No, details of any satsangi in your family & their relationship with you" grow>{a.familySatsangiDetails}</F></div>
        <div className="p-row"><F label="Languages known: a) To read & write" grow>{a.languagesReadWrite}</F></div>
        <div className="p-row"><F label="b) To speak" grow>{a.languagesSpeak}</F></div>
        <div className="p-row"><F label="c) To understand" grow>{a.languagesUnderstand}</F></div>
        <div className="p-row"><F label="Previous Sewa Experience – Dept." grow>{a.prevSewaDept}</F><F label="Centre" grow>{a.prevSewaCentre}</F><F label="Year">{a.prevSewaYear}</F></div>
        <div className="p-row"><F label="Medical Ailments" grow>{med || 'None'}</F></div>
        <p className="p-decl">
          Kindly enrol me for Sewa. If I am given an opportunity of doing Sewa, I will accept whatever Sewa is allotted to me in whichever
          Department, and assure that I will do my best to discharge the responsibilities assigned to me.
        </p>
        <div className="p-row p-sign"><F label="Date">{fmt(a.applicationDate)}</F><F label="Signature of Applicant"><Sig s={a.signature} /></F></div>

        <table className="p-table">
          {s.relocated && (
            <caption className="p-transfer">
              ☑ Relocated from another centre – NOC requested (sponsor details optional){s.relocatedDetails && <> — Details: {s.relocatedDetails}</>}
            </caption>
          )}
          <thead>
            <tr><th>Name of the Sponsor</th><th>Department</th><th>Badge No.</th><th>Relationship</th><th>Initiated Yes/No</th><th>Known since</th></tr>
          </thead>
          <tbody>
            <tr><td>{s.name}</td><td>{s.department}</td><td>{s.badgeNo}</td><td>{s.relationship}</td><td>{s.initiated}</td><td>{formatKnownSince(s)}</td></tr>
          </tbody>
        </table>
        <div className="p-row p-sign"><span className="grow" /><F label="Signature of Sponsor"><Sig s={s.signature} /></F></div>

        <div className="p-office">
          <div className="p-sub">FOR OFFICE USE ONLY</div>
          <div className="p-row"><F label="Documents Received" grow>{app.review.documentsReceived}</F></div>
          <div className="p-row"><F label="Remarks (If any)" grow>{app.review.remarks}</F></div>
          <div className="p-row"><span className="grow" /><F label="Department Allotted">{app.review.departmentAllotted}</F></div>
        </div>
        <div className="p-row p-sign p-final">
          <span className="p-sigblock"><Sig s={app.approval.signature} /><span>Authorized Signatory, {centre.name}</span><small>{app.approval.signatoryName}</small></span>
          <span className="p-sigblock"><Sig s={app.review.signature} /><span>HOD Sewa Samiti</span><small>{app.review.hodName}</small></span>
        </div>
      </div>

      <div className="paper attachments-page">
        <h3>Form No. {app.formNo} — {review ? 'Documents (click to open)' : 'Attached documents'}</h3>
        {additionalComment && <p><strong>Additional documents – comments:</strong> {additionalComment}</p>}
        {review ? (
          <div className="doc-tiles">
            {attachments.map(([label, att, comment]) => (
              <DocTile key={label} label={label} att={att} comment={comment} />
            ))}
          </div>
        ) : (
        <div className="att-grid">
          {attachments.map(([label, att, comment]) => (
            <figure key={label}>
              <figcaption>{label}</figcaption>
              {!att ? <em>Not provided</em> : att.type.startsWith('image/') ? <img src={att.dataUrl} alt={label} /> : <DocButton label={`${att.name} (PDF)`} attachment={att} />}
              {comment?.trim() && <p className="att-comment">Comments: {comment}</p>}
            </figure>
          ))}
        </div>
        )}
      </div>
    </>
  );
}
