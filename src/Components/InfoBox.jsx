export default function InfoBox({ icon = "🎮", title = "How to Use", items = [] }) {
  const defaultItems = [
    "Allow microphone access",
    "Click \"Start\" to begin",
    "Use hand gestures to click",
    "Open Controls for settings"
  ];

  const listItems = items.length > 0 ? items : defaultItems;

  return (
    <div className="info-box">
      <h3 className="info-title">{icon} {title}</h3>
      <ul className="info-list">
        {listItems.map((item, index) => (
          <li key={index}>
            <span className="check">✓</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}