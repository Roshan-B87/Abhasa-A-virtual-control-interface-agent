import isometricLogo from '../../assets/isometric.png';

export default function Header({ title = "Abhasa", subtitle = "Virtual Click Control", icon = "🎯" }) {
  return (
    <div className="header">
      <img 
        src={isometricLogo} 
        alt="Abhasa Logo" 
        className="header-logo"
      />
      <div className="header-content">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}