import { useCallback, useEffect, useState, type JSX } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { useAuth, useCurrentUser } from '../auth';
import { repo } from '../data';
import { ApplicantStep } from '../steps/ApplicantStep';
import { ApprovalStep, BadgeStep, DocumentsStep, ReviewStep, SponsorStep } from '../steps/OtherSteps';
import { findCentre, fullName, STEPS, statusLabel, stepIndex, DEFAULT_TEMPLATE, type Application, type StepKey, type Template } from '../types';
import { validateFormNo, validateStep, type StepProps, type Updater } from '../workflow';

const STEP_COMPONENTS: Record<StepKey, (p: StepProps) => JSX.Element> = {
  Applicant: ApplicantStep,
  Sponsor: SponsorStep,
  Documents: DocumentsStep,
  Review: ReviewStep,
  Badge: BadgeStep,
  Approval: ApprovalStep,
};

/** Shallow-clones each section so large image strings are shared, not copied. */
const cloneApp = (a: Application): Application => ({
  ...a,
  applicant: { ...a.applicant, medical: { ...a.applicant.medical } },
  sponsor: { ...a.sponsor },
  documents: { ...a.documents },
  review: { ...a.review },
  badge: { ...a.badge },
  approval: { ...a.approval },
  history: [...a.history],
});

export function ApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const { isAdmin } = useAuth();
  const [template, setTemplate] = useState<Template>(DEFAULT_TEMPLATE);
  const [app, setApp] = useState<Application | null>();
  const [all, setAll] = useState<Application[]>([]);
  const [active, setActive] = useState<StepKey>('Applicant');
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([repo.get(Number(id)), repo.getTemplate()]).then(([a, t]) => {
      setTemplate(t);
      if (a && a.status !== 'Completed' && a.status !== 'Rejected') {
        // Fill default names from the centre's template (Settings → Template) if they were left blank.
        const c = findCentre(t, a.badge.centre);
        if (!a.review.hodName && !a.review.signature) a.review.hodName = c.hods[0]?.name ?? '';
        if (!a.approval.signatoryName && !a.approval.signature) a.approval.signatoryName = c.signatory.name;
        if (!a.badge.area && !a.badge.badgeNo) a.badge.area = c.area;
      }
      setApp(a ?? null);
      if (a) setActive(STEPS[Math.min(stepIndex(a), STEPS.length - 1)].key);
    });
    repo.list().then(setAll);
  }, [id]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (confirm('You have unsaved changes. Leave without saving?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const update: Updater = useCallback((mutate) => {
    setApp((prev) => {
      const d = cloneApp(prev!);
      mutate(d);
      return d;
    });
    setDirty(true);
    setMsg('');
  }, []);

  if (app === undefined) return <p>Loading...</p>;
  if (app === null) return <p>Application not found. <Link to="/">Back</Link></p>;

  const current = stepIndex(app);
  const activeIdx = STEPS.findIndex((s) => s.key === active);
  const closed = app.status === 'Completed' || app.status === 'Rejected';
  const readOnly = closed || activeIdx > current;
  const isCurrentStep = app.status === active;
  const StepView = STEP_COMPONENTS[active];

  const persist = async (next: Application, note: string) => {
    await repo.save(next);
    setApp(next);
    setAll((list) => list.map((x) => (x.id === next.id ? next : x)));
    setDirty(false);
    setErrors([]);
    setMsg(note);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addHistory = (a: Application, action: string, note?: string) => a.history.push({ at: new Date().toISOString(), action, note, by: user.displayName });

  const saveDraft = async () => {
    const next = cloneApp(app);
    const formNoErrs = validateFormNo(next, all);
    if (formNoErrs.length) return setErrors(formNoErrs);
    if (!isCurrentStep) {
      // Editing a step that was already completed: it must stay valid.
      const errs = validateStep(active, next, all);
      if (errs.length) return setErrors(errs);
      addHistory(next, `Edited: ${STEPS[activeIdx].label}`);
    }
    await persist(next, 'Saved');
  };

  const completeStep = async () => {
    const errs = validateStep(active, app, all);
    if (errs.length) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const next = cloneApp(app);
    const nextStep = STEPS[activeIdx + 1];
    next.status = nextStep ? nextStep.key : 'Completed';
    if (active === 'Documents' && !next.review.documentsReceived) {
      const d = next.documents;
      next.review.documentsReceived = [d.passportPhoto && 'Passport photo', d.idProof && 'Photo ID proof', d.addressProof && 'Address proof', d.livePhoto && 'Current Photo']
        .filter(Boolean)
        .join(', ');
    }
    addHistory(next, `Completed: ${STEPS[activeIdx].label}`);
    await persist(next, nextStep ? `Step completed. Next: ${nextStep.label} (${nextStep.who})` : 'Application approved and completed 🎉');
    if (nextStep) setActive(nextStep.key);
  };

  const rejectionNote = (reason: string) => `Rejected: ${reason}`;
  const withNote = (remarks: string, note: string) => (remarks.trim() ? `${remarks.trimEnd()}\n${note}` : note);
  const withoutNote = (remarks: string, note: string) =>
    remarks
      .split('\n')
      .filter((l) => l !== note)
      .join('\n');

  const reject = async () => {
    const reason = prompt('Reason for rejection (added to Remarks):')?.trim();
    if (!reason) return;
    const next = cloneApp(app);
    next.rejectedAtStep = active;
    next.rejectionReason = reason;
    next.status = 'Rejected';
    if (active === 'Review') next.review.remarks = withNote(next.review.remarks, rejectionNote(reason));
    if (active === 'Approval') next.approval.remarks = withNote(next.approval.remarks, rejectionNote(reason));
    addHistory(next, `Rejected at: ${STEPS[activeIdx].label}`, reason);
    await persist(next, 'Application rejected');
  };

  const reopen = async () => {
    if (!confirm('Reopen this application for changes?')) return;
    const next = cloneApp(app);
    const back: StepKey = app.status === 'Rejected' ? app.rejectedAtStep ?? 'Applicant' : 'Approval';
    if (app.status === 'Rejected' && app.rejectionReason) {
      // The rejection stays in History; drop it from Remarks so it is not printed on an approved form.
      const note = rejectionNote(app.rejectionReason);
      if (back === 'Review') next.review.remarks = withoutNote(next.review.remarks, note);
      if (back === 'Approval') next.approval.remarks = withoutNote(next.approval.remarks, note);
    }
    next.status = back;
    next.rejectedAtStep = undefined;
    next.rejectionReason = undefined;
    if (back === 'Approval') next.approval = { ...next.approval, signature: undefined, reviewed: false };
    addHistory(next, 'Reopened');
    await persist(next, `Reopened at: ${STEPS.find((s) => s.key === back)!.label}`);
    setActive(back);
  };

  const remove = async () => {
    if (!confirm(`Delete form No. ${app.formNo} permanently?`)) return;
    await repo.delete(app.id!);
    setDirty(false);
    navigate('/');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <Link to="/" className="muted small">← All applications</Link>
          <h1>
            <span className="form-no">No. {app.formNo}</span> {fullName(app.applicant)}
          </h1>
          <span className={`status st-${app.status}`}>{statusLabel(app.status)}</span>
          {app.status === 'Rejected' && <span className="error"> — {app.rejectionReason}</span>}
        </div>
        <div className="row">
          <Link className="btn" to={`/application/${app.id}/print`}>🖨 Print / view form</Link>
          {closed && <button className="btn" onClick={reopen}>Reopen</button>}
          {isAdmin && <button className="btn danger" onClick={remove}>Delete</button>}
        </div>
      </div>

      <ol className="stepper">
        {STEPS.map((s, i) => {
          const state = i < current ? 'done' : i === current && !closed ? 'current' : app.status === 'Rejected' && i === current ? 'rejected' : 'todo';
          return (
            <li key={s.key} className={`${state}${s.key === active ? ' active' : ''}`}>
              <button disabled={i > current} onClick={() => { setActive(s.key); setErrors([]); }}>
                <span className="dot">{state === 'done' ? '✓' : state === 'rejected' ? '✕' : i + 1}</span>
                <span className="step-label">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="muted small">
        <strong>{STEPS[activeIdx].label}</strong> — to be filled by: {STEPS[activeIdx].who}
        {!isCurrentStep && !closed && activeIdx < current && ' · already completed; changes will be logged'}
      </p>

      {msg && <div className="banner ok">{msg}</div>}
      {errors.length > 0 && (
        <div className="banner err">
          <strong>Please fix the following:</strong>
          <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <StepView key={`${app.id}-${active}`} app={app} update={update} readOnly={readOnly} template={template} />

      {!readOnly && (
        <div className="actions">
          <button className="btn" onClick={saveDraft} disabled={!dirty}>
            {isCurrentStep ? 'Save draft' : 'Save changes'}
          </button>
          {(active === 'Review' || active === 'Approval') && isCurrentStep && (
            <button className="btn danger" onClick={reject}>Reject</button>
          )}
          {isCurrentStep && (
            <button className="btn primary" onClick={completeStep}>
              {active === 'Approval' ? 'Approve & complete' : 'Next →'}
            </button>
          )}
        </div>
      )}

      <details className="history">
        <summary>History ({app.history.length})</summary>
        <ul>
          {[...app.history].reverse().map((h, i) => (
            <li key={i}>
              <span className="muted small">{new Date(h.at).toLocaleString()}</span> — {h.action}
              {h.note && <em> ({h.note})</em>}
              {h.by && <span className="muted small"> · by {h.by}</span>}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
