import { diagnosisChecks, ticketProgress } from "../content";
import { AirConditionerIllustration } from "../illustrations/AirConditionerIllustration";

function VoiceNote() {
  const waveHeights = [6, 12, 18, 9, 15, 20, 11, 16, 7, 13, 18, 10, 14, 8, 12];
  return (
    <div className="message message-customer">
      <div className="voice-note">
        <span className="voice-note-play" aria-hidden="true">
          <svg viewBox="0 0 12 12" width="10" height="10">
            <path d="M3 2 L10 6 L3 10 Z" fill="currentColor" />
          </svg>
        </span>
        <span className="voice-note-wave" aria-hidden="true">
          {waveHeights.map((height, index) => (
            <span key={index} style={{ height }} />
          ))}
        </span>
        <span className="voice-note-length">0:12</span>
      </div>
      <p className="voice-note-transcript">AC cooling aagala, display la E4 nu varudhu</p>
    </div>
  );
}

function PhoneChat() {
  return (
    <div className="phone">
      <div className="phone-chat-header">
        <span className="phone-avatar" aria-hidden="true">
          R
        </span>
        <span>
          <strong>Repairo</strong>
          <small>replies in your language</small>
        </span>
      </div>
      <div className="phone-messages">
        <VoiceNote />
        <div className="message message-customer message-photo">
          <AirConditionerIllustration displayText="E4" showOpenCover={false} highlightLabel={null} />
        </div>
        <div className="message message-repairo">
          Under warranty till March 2027. E4 usually means a blocked air filter. Want me to show you on video?
        </div>
        <div className="message-choices">
          <span>Call me</span>
          <span className="message-choice-picked">Show me on video</span>
        </div>
      </div>
    </div>
  );
}

function ServiceConsole() {
  return (
    <div className="console">
      <div className="console-bar">
        <span className="console-ticket">RP-1043</span>
        <span className="console-meta">Air conditioner · CX-15 · Chennai</span>
        <span className="console-state">In progress</span>
      </div>
      <div className="console-body">
        <div className="console-column">
          <h3>Diagnosis</h3>
          {diagnosisChecks.map((check) => (
            <div key={check.label} className="meter">
              <span className="meter-label">{check.label}</span>
              <span className="meter-track">
                <span className="meter-fill" style={{ width: `${Math.max(check.value, 2)}%` }} />
              </span>
              <span className="meter-value">{check.value}%</span>
            </div>
          ))}
          <dl className="console-facts">
            <div>
              <dt>Likely part</dt>
              <dd>None — clean the filter</dd>
            </div>
            <div>
              <dt>Warranty</dt>
              <dd>Valid till Mar 2027</dd>
            </div>
          </dl>
        </div>
        <div className="console-column">
          <h3>Progress</h3>
          <ol className="progress-list">
            {ticketProgress.map((step) => (
              <li key={step.label} className={`progress-step progress-step-${step.state}`}>
                <span className="progress-marker" aria-hidden="true" />
                <span>
                  <strong>{step.label}</strong>
                  <small>{step.detail}</small>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="console-video">
        <div className="console-video-frame">
          <AirConditionerIllustration displayText="E4" showOpenCover highlightLabel="Air filter" />
        </div>
        <p>
          <strong>Live video help</strong>
          Lift the front cover. Slide out the filter in the box and wash it in plain water.
        </p>
      </div>
    </div>
  );
}

export function ProductPreview() {
  return (
    <div className="preview" aria-label="Example of a Repairo service ticket">
      <ServiceConsole />
      <PhoneChat />
    </div>
  );
}
