import { useEndorsement } from '../hooks/useEndorsement.js';

export function EndorseButton({ reel }) {
  const { endorse, feedback } = useEndorsement(reel._id);
  const pending = feedback.status === 'pending';
  return <div className="endorsement">
    <button className="endorse-button" type="button" onClick={endorse} disabled={pending}
      aria-label={'Endorse evidence: ' + reel.title} aria-busy={pending}>
      <span aria-hidden="true">↗</span> {pending ? 'Sending…' : 'Endorse'} <span className="counter">{reel.endorsements}</span>
    </button>
    <p className={'feedback feedback-' + feedback.status} role="status">{feedback.message}</p>
  </div>;
}
