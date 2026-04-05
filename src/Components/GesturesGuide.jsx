export default function GesturesGuide({ gestures = null }) {
  const defaultGestures = [
    { emoji: '✌️', name: 'Pinch', action: 'Click' },
    { emoji: '👌', name: 'Peace', action: 'Double' },
    { emoji: '👍', name: 'Thumbs', action: 'Right' }
  ];

  const gestureList = gestures || defaultGestures;

  return (
    <div className="gestures-card">
      <p className="gestures-title">👆 Gestures Guide</p>
      <div className="gestures-grid">
        {gestureList.map((gesture, index) => (
          <div key={index} className="gesture-item">
            <p className="gesture-emoji">{gesture.emoji}</p>
            <p className="gesture-name">{gesture.name}</p>
            <p className="gesture-action">{gesture.action}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
