const ratingStars = 5;

export function FollowUpScene() {
  return (
    <div className="scene scene-follow-up">
      <div className="scene-chat">
        <p className="scene-bubble scene-bubble-repairo scene-appear">
          <strong>Reminder</strong> Karthik visits tomorrow, 10:00 – 12:00.
        </p>
        <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-1">Karthik is on the way. Arriving by 10:15.</p>
        <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-2">Is your AC working well now? Rate us 1 to 5.</p>
        <div className="scene-bubble scene-bubble-customer scene-appear scene-delay-3">
          <span className="scene-stars" aria-label="5 out of 5 stars">
            {Array.from({ length: ratingStars }, (_, index) => (
              <svg key={index} viewBox="0 0 24 24" width="22" height="22" style={{ animationDelay: `${2.6 + index * 0.15}s` }}>
                <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
              </svg>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
