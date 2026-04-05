export default function Button({ onClick, children, variant = 'primary', disabled = false, className = '' }) {
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`btn btn-${variant} ${className}`}
    >
      {children}
    </button>
  );
}
