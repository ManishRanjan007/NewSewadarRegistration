import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PrintForm } from '../components/PrintForm';
import { repo } from '../data';
import { DEFAULT_TEMPLATE, type Application, type Template } from '../types';

export function PrintPage() {
  const { id } = useParams();
  const [app, setApp] = useState<Application | null>();
  const [template, setTemplate] = useState<Template>(DEFAULT_TEMPLATE);
  useEffect(() => {
    repo.get(Number(id)).then((a) => setApp(a ?? null));
    repo.getTemplate().then(setTemplate);
  }, [id]);
  if (app === undefined) return <p>Loading...</p>;
  if (app === null) return <p>Not found</p>;

  return (
    <div>
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <Link className="btn" to={`/application/${app.id}`}>← Back</Link>
        <button className="btn primary" onClick={() => window.print()}>🖨 Print</button>
      </div>
      <PrintForm app={app} template={template} />
    </div>
  );
}