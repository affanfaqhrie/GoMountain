import { useId } from 'react';

// Checkbox native yang digambar ulang; seluruh baris label jadi area sentuh.
export default function Checkbox({ name, label, checked, onChange }) {
  const id = useId();
  return (
    <label className="checkbox" htmlFor={id}>
      <input id={id} name={name} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
