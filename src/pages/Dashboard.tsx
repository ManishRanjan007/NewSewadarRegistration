import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { repo } from '../data';
import { fullName, STEPS, statusLabel, type Application, type Status } from '../types';

type Tab = 'Pending' | 'Completed' | 'Rejected' | 'All';
type StepFilter = Status | 'AllPending';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'Pending', label: 'Pending', icon: '⏳' },
  { key: 'Completed', label: 'Completed', icon: '✅' },
  { key: 'Rejected', label: 'Rejected', icon: '✖' },
  { key: 'All', label: 'All', icon: '📋' },
];
const TAB_KEY = 'newSewadarRegistration.dashboard.tab';
const STEP_KEY = 'newSewadarRegistration.dashboard.step';
const inTab = (a: Application, tab: Tab) =>
  tab === 'All' || (tab === 'Pending' ? a.status !== 'Completed' && a.status !== 'Rejected' : a.status === tab);

export function Dashboard() {
  const [apps, setApps] = useState<Application[]>();
  const [query, setQuery] = useState('');
  const [tab, setTabState] = useState<Tab>(() => (sessionStorage.getItem(TAB_KEY) as Tab) || 'Pending');
  const [step, setStepState] = useState<StepFilter>(() => (sessionStorage.getItem(STEP_KEY) as StepFilter) || 'AllPending');
  const [configured, setConfigured] = useState(true);
  const [nextNo, setNextNo] = useState<number>();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();

  const setTab = (t: Tab) => {
    sessionStorage.setItem(TAB_KEY, t);
    setTabState(t);
  };
  const setStep = (s: StepFilter) => {
    sessionStorage.setItem(STEP_KEY, s);
    setStepState(s);
  };

  useEffect(() => {
    repo.list().then(setApps);
    repo.isFormNoConfigured().then(setConfigured);
    repo.getNextFormNo().then(setNextNo);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    apps?.forEach((a) => (c[a.status] = (c[a.status] ?? 0) + 1));
    for (const t of TABS) c[t.key] = apps?.filter((a) => inTab(a, t.key)).length ?? 0;
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (apps ?? []).filter(
      (a) =>
        inTab(a, tab) &&
        (tab !== 'Pending' || step === 'AllPending' || a.status === step) &&
        (!q ||
          [String(a.formNo), fullName(a.applicant), a.applicant.mobile, a.applicant.aadhaarNo, a.badge.badgeNo]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  }, [apps, query, tab, step]);

  const createNew = async () => {
    const app = await repo.create(user?.displayName);
    navigate(`/application/${app.id}`);
  };

  return (
    <div>
      <div className="page-head">
        <h1>Sewa applications</h1>
        <button className="btn primary" onClick={createNew}>
          + New application {nextNo !== undefined && <span className="muted-inv">(No. {nextNo})</span>}
        </button>
      </div>

      {!configured && (
        <div className="banner">
          The starting form number has not been set yet (currently {nextNo}).{' '}
          {isAdmin ? <Link to="/settings">Set it in Settings</Link> : 'Ask an admin to set it in Settings'}.
        </div>
      )}

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab tab-${t.key}${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
            <span>{t.icon} {t.label}</span>
            <span className="tab-count">{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>
      {tab === 'Pending' && (
        <div className="filters">
          <button className={`chip${step === 'AllPending' ? ' active' : ''}`} onClick={() => setStep('AllPending')}>
            All pending ({counts.Pending ?? 0})
          </button>
          {STEPS.map((s) => (
            <button key={s.key} className={`chip${step === s.key ? ' active' : ''}`} onClick={() => setStep(s.key)}>
              {s.label} ({counts[s.key] ?? 0})
            </button>
          ))}
        </div>
      )}
      <input className="search" placeholder="Search by form no., name, mobile, Aadhaar or badge no." value={query} onChange={(e) => setQuery(e.target.value)} />

      {!apps ? (
        <p>Loading...</p>
      ) : visible.length === 0 ? (
        <p className="muted">{tab === 'Pending' && !query ? 'No pending applications. 🎉' : 'No applications found.'}</p>
      ) : (
        <div className="cards">
          {visible.map((a) => {
            const photo = a.documents.livePhoto?.dataUrl ?? a.documents.passportPhoto?.dataUrl;
            return (
              <Link key={a.id} to={`/application/${a.id}`} className="card">
                <div className="thumb">{photo ? <img src={photo} alt="" /> : <span>👤</span>}</div>
                <div className="card-body">
                  <div className="card-top">
                    <strong className="form-no">No. {a.formNo}</strong>
                    <span className={`status st-${a.status}`}>{statusLabel(a.status)}</span>
                  </div>
                  <div className="card-name">{fullName(a.applicant)}</div>
                  <div className="muted small">
                    {a.applicant.mobile && <>📱 {a.applicant.mobile} · </>}
                    {a.badge.badgeNo && <>🪪 {a.badge.badgeNo} · </>}
                    {a.review.departmentAllotted && <>{a.review.departmentAllotted} · </>}
                    Updated {new Date(a.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
