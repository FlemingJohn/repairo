import { AirConditionerIllustration } from "../../illustrations/AirConditionerIllustration";
import { ChatPhone } from "./ChatPhone";

const waveBars = [6, 12, 18, 9, 15, 20, 11, 16, 7, 13, 18, 10, 14, 8, 12, 17];

export function SpeakScene() {
  return (
    <ChatPhone>
      <div className="scene-bubble scene-bubble-customer scene-vn scene-appear">
        <span className="scene-vn-play" aria-hidden="true">
          <svg viewBox="0 0 12 12" width="10" height="10">
            <path d="M3 2 L10 6 L3 10 Z" fill="currentColor" />
          </svg>
        </span>
        <span className="scene-vn-wave" aria-hidden="true">
          {waveBars.map((height, index) => (
            <span key={index} style={{ height }} />
          ))}
        </span>
        <span className="scene-vn-time">0:12</span>
      </div>
      <p className="scene-bubble scene-bubble-customer scene-appear scene-delay-1">
        <span className="scene-transcript">AC cooling aagala, display la E4 nu varudhu</span>
        <small>The AC isn't cooling, the display shows E4</small>
      </p>
      <div className="scene-bubble scene-bubble-photo scene-appear scene-delay-2">
        <AirConditionerIllustration displayText="E4" showOpenCover={false} highlightLabel={null} />
      </div>
    </ChatPhone>
  );
}
