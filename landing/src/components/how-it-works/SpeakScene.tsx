import { AirConditionerIllustration } from "../../illustrations/AirConditionerIllustration";

const liveWaveBars = 22;

export function SpeakScene() {
  return (
    <div className="scene scene-speak">
      <div className="scene-chat">
        <div className="scene-recording">
          <span className="scene-microphone" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </span>
          <span className="scene-live-wave" aria-hidden="true">
            {Array.from({ length: liveWaveBars }, (_, index) => (
              <span key={index} style={{ animationDelay: `${(index % 7) * 0.09}s` }} />
            ))}
          </span>
          <span className="scene-recording-time">0:12</span>
        </div>
        <p className="scene-bubble scene-bubble-customer scene-appear scene-delay-1">
          <span className="scene-transcript">AC cooling aagala, display la E4 nu varudhu</span>
          <small>The AC isn't cooling, the display shows E4</small>
        </p>
        <div className="scene-bubble scene-bubble-photo scene-appear scene-delay-2">
          <AirConditionerIllustration displayText="E4" showOpenCover={false} highlightLabel={null} />
        </div>
      </div>
    </div>
  );
}
