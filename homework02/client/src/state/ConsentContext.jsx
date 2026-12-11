import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ConsentContext = createContext(undefined);

export function ConsentProvider({ children }) {
  const [pendingDraft, setPendingDraft] = useState(null);
  const dialogRef = useRef(null);
  const resolverRef = useRef(null);

  const finish = useCallback((approved) => {
    const pending = resolverRef.current;
    pending?.signal?.removeEventListener('abort', pending.onAbort);
    pending?.resolve(approved);
    resolverRef.current = null;
    setPendingDraft(null);
  }, []);

  const requestApproval = useCallback((draft, signal) => new Promise((resolve) => {
    if (signal?.aborted || resolverRef.current) {
      resolve(false);
      return;
    }
    const onAbort = () => finish(false);
    resolverRef.current = { resolve, signal, onAbort };
    signal?.addEventListener('abort', onAbort, { once: true });
    setPendingDraft(draft);
  }), [finish]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (pendingDraft && !dialog.open) dialog.showModal();
    if (!pendingDraft && dialog.open) dialog.close();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [pendingDraft]);

  useEffect(() => () => {
    const pending = resolverRef.current;
    pending?.signal?.removeEventListener('abort', pending.onAbort);
    pending?.resolve(false);
    resolverRef.current = null;
  }, []);

  return (
    <ConsentContext.Provider value={requestApproval}>
      {children}
      <dialog ref={dialogRef} aria-labelledby="consent-title" aria-describedby="consent-description" onCancel={(event) => {
        event.preventDefault();
        finish(false);
      }}>
        {pendingDraft && <form method="dialog" className="consent-content">
          <p className="eyebrow">REVIEW BEFORE STAGING</p>
          <h2 id="consent-title">Approve this appeal draft?</h2>
          <p id="consent-description" className="consent-warning">This text is unverified community-submitted content. Approval stages a private draft in this demo session; it does not publish anything.</p>
          <h3>{pendingDraft.title}</h3>
          <pre>{pendingDraft.body}</pre>
          {pendingDraft.evidence?.length > 0 && <ul aria-label="Attached evidence">{pendingDraft.evidence.map((item) => (
            <li key={item._id}>{item.title} · {item.verificationStatus}</li>
          ))}</ul>}
          <div className="consent-actions">
            <button className="secondary-button" type="button" onClick={() => finish(false)}>Cancel</button>
            <button className="primary-button" type="button" onClick={() => finish(true)}>Approve and stage draft</button>
          </div>
        </form>}
      </dialog>
    </ConsentContext.Provider>
  );
}

export function useConsentRequest() {
  const requestApproval = useContext(ConsentContext);
  if (!requestApproval) throw new Error('useConsentRequest must be used inside ConsentProvider.');
  return requestApproval;
}
