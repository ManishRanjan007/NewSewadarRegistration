import { useEffect, useState } from 'react';
import { repo } from '../data';
import { TemplatePanel } from './SettingsPanels';

export function SettingsPage() {
  const [nextNo, setNextNo] = useState('');
  const [msg, setMsg] = useState('');
  const [usage, setUsage] = useState('');

  useEffect(() => {
    repo.getNextFormNo().then((n) => setNextNo(String(n)));
    navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined) setUsage(`${(e.usage / 1024 / 1024).toFixed(1)} MB used of ~${((e.quota ?? 0) / 1024 / 1024 / 1024).toFixed(1)} GB available`);
    });
  }, []);

  const saveNo = async () => {
    const n = Number(nextNo);
    if (!Number.isInteger(n) || n < 1) return setMsg('Enter a valid positive number');
    await repo.setNextFormNo(n);
    setMsg(`Next application will get form No. ${n}`);
  };

  const exportData = async () => {
    const blob = new Blob([await repo.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `new-sewadar-registration-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file?: File) => {
    if (!file || !confirm('This will REPLACE all applications and settings on this device with the backup (and users, if the backup has any). Continue?')) return;
    try {
      const n = await repo.importAll(await file.text());
      setMsg(`Imported ${n} applications. Reloading...`);
      setTimeout(() => location.reload(), 1000);
    } catch (e) {
      setMsg(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="narrow">
      <h1>Settings</h1>
      <TemplatePanel />
      <fieldset className="section">
        <legend>Form number</legend>
        <p className="muted">Each new application gets this number, then it is incremented automatically. Numbers already in use are skipped.</p>
        <div className="row">
          <input type="number" min={1} value={nextNo} onChange={(e) => setNextNo(e.target.value)} />
          <button className="btn primary" onClick={saveNo}>Save</button>
        </div>
      </fieldset>
      <fieldset className="section">
        <legend>Data (stored on this device for the demo)</legend>
        {usage && <p className="muted">{usage}</p>}
        <div className="row">
          <button className="btn" onClick={exportData}>Export backup (JSON)</button>
          <label className="btn">
            Import backup
            <input type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
          </label>
        </div>
      </fieldset>
      {msg && <p className="banner">{msg}</p>}
    </div>
  );
}
