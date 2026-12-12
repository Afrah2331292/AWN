import { useState } from 'react';
import { ErrorBox } from './Shared';
import ConfirmDialog from './ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { MAX_REQUEST_MESSAGE, MIN_REQUEST_MESSAGE } from '../services/requestPolicy';

// Request form: the student MUST explain why they want this mentor, then confirm before sending.
export default function RequestForm({ student, mentor, reason, onSent, onCancel }) {
  const { data: { sendRequest } } = useAuth();
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const len = message.trim().length;
  const valid = len >= MIN_REQUEST_MESSAGE && len <= MAX_REQUEST_MESSAGE;

  const review = (e) => {
    e.preventDefault();
    if (!valid) return setError(new Error(`Write at least ${MIN_REQUEST_MESSAGE} characters explaining why you are asking ${mentor.name}.`));
    setError(null); setConfirming(true);
  };
  const send = async () => {
    setBusy(true); setError(null);
    try { await sendRequest(student, mentor, reason, message); setConfirming(false); onSent?.(mentor.name); }
    catch (err) { setError(err); setConfirming(false); }
    finally { setBusy(false); }
  };

  return (<>
    <form className="request-compose" onSubmit={review} noValidate>
      <label>
        Why do you want {mentor.name} as your mentor? <span className="req-mark">(required)</span>
        <textarea rows={5} maxLength={MAX_REQUEST_MESSAGE} value={message} disabled={busy} required aria-describedby={`hint-${mentor.id}`}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Introduce yourself, say what you want to achieve, and why this mentor fits." />
        <span id={`hint-${mentor.id}`} className={`counter ${len > 0 && len < MIN_REQUEST_MESSAGE ? 'bad' : ''}`}>
          {len < MIN_REQUEST_MESSAGE ? `${MIN_REQUEST_MESSAGE - len} more characters needed` : `${len}/${MAX_REQUEST_MESSAGE}`}
        </span>
      </label>
      <p className="muted small">You can cancel the request from your dashboard any time before the mentor accepts it.</p>
      <ErrorBox error={error} />
      <div className="between">
        <button className="btn" type="submit" disabled={busy || !valid}>Send request</button>
        {onCancel && <button className="ghost" type="button" disabled={busy} onClick={onCancel}>Close</button>}
      </div>
    </form>
    <ConfirmDialog open={confirming} busy={busy} title={`Send request to ${mentor.name}?`}
      confirmText="Yes, send request" cancelText="Keep editing" onConfirm={send} onCancel={() => setConfirming(false)}>
      <p>You can only have <strong>one open request</strong> at a time, so you won't be able to ask another mentor until this one is answered or cancelled.</p>
      <p>You can cancel it from your dashboard until the mentor accepts.</p>
    </ConfirmDialog>
  </>);
}
