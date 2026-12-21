import { LoaderCircle } from 'lucide-react';

function LoadingState({ message = 'Loading notes...' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <LoaderCircle className="loading-state__spinner" size={28} aria-hidden="true" />
      <p className="loading-state__text">{message}</p>
    </div>
  );
}

export default LoadingState;
