import { videoHelpPoints } from "../content";
import { RemoteIllustration } from "../illustrations/RemoteIllustration";

export function VideoHelpSection() {
  return (
    <section className="video-help" id="video-help">
      <div className="video-help-inner">
        <div className="video-help-copy">
          <h2 className="section-title section-title-light">
            An expert who <em>sees what you see</em>
          </h2>
          <ul className="video-help-points">
            {videoHelpPoints.map((point) => (
              <li key={point.title}>
                <strong>{point.title}</strong>
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="video-help-phone">
          <div className="video-help-screen">
            <div className="video-help-remote">
              <RemoteIllustration highlightedButton="MODE" />
            </div>
            <p className="video-help-caption">Press MODE until you see the snowflake.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
