import { useEffect, useRef, useState } from 'react';
import SignaturePad from 'signature_pad';
import type { Signature } from '../types';

interface Props {
  label: string;
  value?: Signature;
  onChange: (s: Signature | undefined) => void;
  readOnly?: boolean;
  required?: boolean;
}

export function SignatureField({ label, value, onChange, readOnly, required = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePad | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const [editing, setEditing] = useState(!value && !readOnly);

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

  const clear = () => {
    padRef.current?.clear();
    onChange(undefined);
  };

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
            <small className="hint">Sign inside the box using finger, stylus or mouse.</small>
            <button type="button" className="btn small" onClick={clear}>
              Clear
            </button>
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
          <small className="hint">Signed {new Date(value.signedAt).toLocaleString()}</small>
          {!readOnly && (
            <button type="button" className="btn small" onClick={() => { onChange(undefined); setEditing(true); }}>
              Re-sign
            </button>
          )}
        </div>
      ) : (
        <div className="sig-preview empty">Not signed</div>
      )}
    </div>
  );
}
