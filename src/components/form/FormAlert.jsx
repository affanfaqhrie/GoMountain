import { IconAlert } from '../icons.jsx';

// Pesan error level form (mis. kredensial salah). `role="alert"` membuat pembaca layar langsung mengumumkannya.
export default function FormAlert({ children }) {
  if (!children) return null;
  return (
    <p className="form-alert" role="alert">
      <IconAlert size={18} />
      <span>{children}</span>
    </p>
  );
}
