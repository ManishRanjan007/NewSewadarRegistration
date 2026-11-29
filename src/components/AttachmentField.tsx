import { useEffect, useRef, useState } from 'react';
import type { Attachment } from '../types';
import { DocViewer } from './DocViewer';
import { compressImage, fileToStoredDataUrl } from './image';

interface Props {
  label: string;
  value?: Attachment;
  onChange: (a: Attachment | undefined) => void;
  readOnly?: boolean;
  required?: boolean;
  allowPdf?: boolean;
  cameraOnly?: boolean;
  facing?: 'user' | 'environment';
  hint?: string;
}

export function AttachmentField({ label, value, onChange, readOnly, required, allowPdf, cameraOnly, facing = 'environment', hint }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError('');
    try {
      const { dataUrl, type } = await fileToStoredDataUrl(file);
      onChange({ name: file.name, type, dataUrl, addedAt: new Date().toISOString() });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const openCamera = () => {
    // Live camera needs a secure context (https or localhost); otherwise fall back to the OS camera picker.
    if ('mediaDevices' in navigator && window.isSecureContext) setCameraOpen(true);
    else captureRef.current?.click();
  };

  return (
    <div className="field attachment">
      <span className="field-label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      <div className="attachment-box">
        {value ? (
          value.type.startsWith('image/') ? (
            <button type="button" className="thumb-btn" onClick={() => setViewing(true)} title="Click to view">
              <img src={value.dataUrl} alt={label} />
            </button>
          ) : (
            <button type="button" className="pdf link-btn" onClick={() => setViewing(true)}>
              📄 {value.name}
            </button>
          )
        ) : (
          <span className="muted">Nothing added</span>
        )}
        {viewing && value && <DocViewer title={label} attachment={value} onClose={() => setViewing(false)} />}
      </div>
      {!readOnly && (
        <div className="row">
          {!cameraOnly && (
            <button type="button" className="btn small" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
          )}
          <button type="button" className="btn small" onClick={openCamera}>
            📷 Camera
          </button>
          {value && (
            <button type="button" className="btn small danger" onClick={() => onChange(undefined)}>
              Remove
            </button>
          )}
        </div>
      )}
      {hint && <small className="hint">{hint}</small>}
      {error && <small className="error">{error}</small>}
      <input ref={fileRef} type="file" hidden accept={allowPdf ? 'image/*,application/pdf' : 'image/*'}
        onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={captureRef} type="file" hidden accept="image/*" capture={facing}
        onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
      {cameraOpen && (
        <CameraDialog
          facing={facing}
          onClose={() => setCameraOpen(false)}
          onCapture={async (dataUrl) => {
            setCameraOpen(false);
            onChange({ name: `${label}.jpg`, type: 'image/jpeg', dataUrl: await compressImage(dataUrl), addedAt: new Date().toISOString() });
          }}
        />
      )}
    </div>
  );
}

function CameraDialog({ facing, onClose, onCapture }: { facing: 'user' | 'environment'; onClose: () => void; onCapture: (dataUrl: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState(facing);
  const [error, setError] = useState('');

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: mode, width: { ideal: 1280 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch((e: Error) => setError(`Camera unavailable: ${e.message}`));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [mode]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    onCapture(canvas.toDataURL('image/jpeg', 0.9));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {error ? <p className="error">{error}</p> : <video ref={videoRef} autoPlay playsInline muted className="camera-video" />}
        <div className="row">
          <button type="button" className="btn primary" onClick={capture} disabled={!!error}>
            Capture
          </button>
          <button type="button" className="btn" onClick={() => setMode(mode === 'user' ? 'environment' : 'user')}>
            Switch camera
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
