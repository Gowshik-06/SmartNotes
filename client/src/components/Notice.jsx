import { CircleAlert, CircleCheck, X } from 'lucide-react';

function Notice({ type = 'success', message, onDismiss }) {
  const isError = type === 'error';
  const Icon = isError ? CircleAlert : CircleCheck;

  return (
    <div
      className={`notice notice--${isError ? 'error' : 'success'}`}
      role={isError ? 'alert' : 'status'}
    >
      <Icon className="notice__icon" size={18} aria-hidden="true" />
      <p className="notice__message">{message}</p>
      <button
        type="button"
        className="notice__close"
        aria-label="Dismiss message"
        title="Dismiss"
        onClick={onDismiss}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export default Notice;
