import { useEffect, useState } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

// State form ringkas: validasi per field setelah field pernah ditinggal (blur),
// validasi penuh saat submit, lalu status 'idle' | 'submitting' | 'success'.
// `validate` mengembalikan { namaField: pesanError } (string kosong = valid).
// `resolveError` mengubah error dari onSubmit menjadi pesan tampilan (mis. kode AuthError
// diterjemahkan lewat kamus); tanpa itu pesan bawaan err.message dipakai apa adanya.
// Pesan error dihitung saat render, bukan disimpan sebagai state, supaya tetap mengikuti
// bahasa aktif saat pengguna mengganti bahasa di tengah mengisi form.
export function useForm({ initial, validate, onSubmit, resolveError = (err) => err?.message }) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle');
  const [failure, setFailure] = useState(null);

  const run = (v, mask = null) =>
    Object.fromEntries(Object.entries(validate(v)).filter(([k, msg]) => msg && (!mask || mask[k])));

  const errors = run(values, touched);
  const formError = failure ? (resolveError(failure) ?? '') : '';

  const setField = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const blurField = (name) => setTouched((prev) => ({ ...prev, [name]: true }));

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'submitting') return;
    const errs = run(values);
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    const firstInvalid = Object.keys(errs)[0];
    if (firstInvalid) {
      e.target.elements[firstInvalid]?.focus();
      return;
    }

    setStatus('submitting');
    setFailure(null);
    try {
      await onSubmit(values);
      setStatus('success');
    } catch (err) {
      setFailure(err);
      setStatus('idle');
    }
  };

  return { values, errors, status, formError, setField, blurField, submit };
}
