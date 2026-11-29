import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { repo } from '../data';
import { fullName, STEPS, statusLabel, type Application, type Status } from '../types';

const FILTERS: (Status | 'All')[] = ['All', ...STEPS.map((s) => s.key), 'Completed', 'Rejected'];

export function Dashboard() {
  const [apps, setApps] = useState<Application[]>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Status | 'All'>('All');
  const [configured, setConfigured] = useState(true);
  const [nextNo, setNextNo] = useState<number>();
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();

  useEffect(() => {
    repo.list().then(setApps);
    repo.isFormNoConfigured().then(setConfigured);
    repo.getNextFormNo().then(setNextNo);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: apps?.length ?? 0 };
    apps?.forEach((a) => (c[a.status] = (c[a.status] ?? 0) + 1));
    return c;
  }, [apps]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (apps ?? []).filter(
      (a) =>
        (filter === 'All' || a.status === filter) &&
        (!q ||
          [String(a.formNo), fullName(a.applicant), a.applicant.mobile, a.applicant.aadhaarNo, a.badge.badgeNo]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  }, [apps, query, filter]);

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

      <div className="filters">
        {FILTERS.map((f) => (
          <button key={f} className={`chip${filter === f ? ' active' : ''} st-${f}`} onClick={() => setFilter(f)}>
            {f === 'All' || f === 'Completed' || f === 'Rejected' ? f : STEPS.find((s) => s.key === f)!.label} ({counts[f] ?? 0})
          </button>
        ))}
      </div>
      <input className="search" placeholder="Search by form no., name, mobile, Aadhaar or badge no." value={query} onChange={(e) => setQuery(e.target.value)} />

      {!apps ? (
        <p>Loading...</p>
      ) : visible.length === 0 ? (
        <p className="muted">No applications found.</p>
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
