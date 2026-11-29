import { useEffect, useState } from 'react';
import type { Attachment } from '../types';

async function toBlobUrl(dataUrl: string) {
  return URL.createObjectURL(await (await fetch(dataUrl)).blob());
}

export function DocViewer({ title, attachment, onClose }: { title: string; attachment: Attachment; onClose: () => void }) {
  const [blobUrl, setBlobUrl] = useState<string>();
  const isImage = attachment.type.startsWith('image/');

  useEffect(() => {
    let url: string | undefined;
    toBlobUrl(attachment.dataUrl).then((u) => setBlobUrl((url = u)));
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [attachment.dataUrl]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal doc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="row spread">
          <strong>{title}</strong>
          <button type="button" className="btn small" onClick={onClose}>✕ Close</button>
        </div>
        <div className="doc-body">
          {isImage ? (
            <img src={attachment.dataUrl} alt={title} />
          ) : blobUrl ? (
            <iframe src={blobUrl} title={title} />
          ) : (
            <p>Loading...</p>
          )}
        </div>
        {blobUrl && (
          <div className="row">
            <a className="btn small" href={blobUrl} target="_blank" rel="noreferrer">Open in new tab</a>
            <a className="btn small" href={blobUrl} download={attachment.name}>Download</a>
          </div>
        )}
      </div>
    </div>
  );
}

/** Button that opens an attachment in the viewer; shows "Not provided" when missing. */
export function DocButton({ label, attachment }: { label: string; attachment?: Attachment }) {
  const [open, setOpen] = useState(false);
  if (!attachment) return <span className="doc-btn missing">✕ {label}: not provided</span>;
  return (
    <>
      <button type="button" className="btn small doc-btn" onClick={() => setOpen(true)}>
        {attachment.type.startsWith('image/') ? '🖼' : '📄'} {label}
      </button>
      {open && <DocViewer title={label} attachment={attachment} onClose={() => setOpen(false)} />}
    </>
  );
}
