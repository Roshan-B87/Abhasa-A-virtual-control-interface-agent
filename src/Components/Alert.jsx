export default function Alert({ type = 'info', message, icon = null }) {
  const icons = {
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
    success: '✅'
  };

  return (
    <div className={`alert alert-${type}`}>
      <span className="alert-icon">{icon || icons[type]}</span>
      <span className="alert-message">{message}</span>
    </div>
  );
}