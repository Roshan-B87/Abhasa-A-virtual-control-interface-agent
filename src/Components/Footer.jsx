export default function Footer({ version = "v1.0.0", powered = "Powered by MediaPipe" }) {
  return (
    <div className="footer">
      <p className="footer-version">Abhasa {version}</p>
      <p className="footer-powered">{powered}</p>
    </div>
  );
}