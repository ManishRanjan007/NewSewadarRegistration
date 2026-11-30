import { useEffect, useRef, useState } from 'react';
import SignaturePad from 'signature_pad';
import type { Signature } from '../types';
import { compressImage } from './image';

interface Props {
  label: string;
  value?: Signature;
  onChange: (s: Signature | undefined) => void;
  readOnly?: boolean;
  required?: boolean;
  /** Start with "Sign" / "Upload" buttons instead of an open drawing pad. */
  collapsed?: boolean;
  /** Saved signature from Settings → Template that can be applied with one click. */
  saved?: Signature;
}

export function SignatureField({ label, value, onChange, readOnly, required = true, saved, collapsed }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePad | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const [editing, setEditing] = useState(!value && !readOnly && !collapsed);

  useEffect(() => {
    if (!editing || readOnly || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext('2d')!.scale(ratio, ratio);
    const pad = new SignaturePad(canvas, { penColor: '#0b2a6f', minWidth: 0.8, maxWidth: 2.4 });
    pad.addEventListener('endStroke', () => {
      onChangeRef.current({ dataUrl: pad.toDataURL('image/png'), signedAt: new Date().toISOString() });
    });
    padRef.current = pad;
    return () => {
      pad.off();
      padRef.current = null;
    };
  }, [editing, readOnly]);

  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const clear = () => {
    padRef.current?.clear();
    onChange(undefined);
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setError('');
    try {
      if (!file.type.startsWith('image/')) throw new Error('Please choose an image file (JPG or PNG).');
      onChange({ dataUrl: await compressImage(file, 800), signedAt: new Date().toISOString(), uploaded: true });
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const uploadButton = (
    <>
      <button type="button" className="btn small" onClick={() => fileRef.current?.click()}>
        Upload image
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
      {saved && (
        <button
          type="button"
          className="btn small primary"
          onClick={() => {
            onChange({ dataUrl: saved.dataUrl, signedAt: new Date().toISOString(), saved: true });
            setEditing(false);
          }}
        >
          ✍ Use saved signature
        </button>
      )}
    </>
  );

  return (
    <div className="field wide">
      <span className="field-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      {editing && !readOnly ? (
        <>
          <canvas ref={canvasRef} className="sig-canvas" />
          <div className="row">
            <small className="hint">Sign inside the box using finger, stylus or mouse, or upload a photo of the signature.</small>
            <button type="button" className="btn small" onClick={clear}>
              Clear
            </button>
            {uploadButton}
            {value && (
              <button type="button" className="btn small" onClick={() => setEditing(false)}>
                Done
              </button>
            )}
          </div>
        </>
      ) : value ? (
        <div className="sig-preview">
          <img src={value.dataUrl} alt="signature" />
          <small className="hint">
            {value.saved ? 'Applied from saved signature' : value.uploaded ? 'Uploaded' : 'Signed'} {new Date(value.signedAt).toLocaleString()}
          </small>
          {!readOnly && (
            <div className="row">
              <button type="button" className="btn small" onClick={() => { onChange(undefined); setEditing(true); }}>
                Re-sign
              </button>
              {uploadButton}
            </div>
          )}
        </div>
      ) : (
        <div className="sig-preview empty">
          Not signed
          {!readOnly && (
            <div className="row">
              <button type="button" className="btn small" onClick={() => setEditing(true)}>
                Sign
              </button>
              {uploadButton}
            </div>
          )}
        </div>
      )}
      {error && <small className="error">{error}</small>}
    </div>
  );
}
