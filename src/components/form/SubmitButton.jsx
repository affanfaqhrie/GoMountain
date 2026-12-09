import { IconCheck } from '../icons.jsx';

// Tombol submit dengan tiga keadaan: normal, memproses (spinner), dan sukses.
// Tidak memakai atribut `disabled` supaya fokus keyboard tidak hilang saat memproses.
// Semua label diteruskan pemanggil (sudah diterjemahkan lewat kamus).
export default function SubmitButton({ status, idleLabel, submittingLabel, successLabel }) {
  const busy = status === 'submitting';
  const success = status === 'success';
  return (
    <button type="submit" className="btn btn-primary btn-block" aria-disabled={busy || success || undefined} aria-busy={busy || undefined}>
      {busy ? <span className="spinner" aria-hidden="true" /> : success ? <IconCheck size={18} /> : null}
      {busy ? submittingLabel : success ? successLabel : idleLabel}
    </button>
  );
}
