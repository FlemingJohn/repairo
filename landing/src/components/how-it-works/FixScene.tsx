import { AirConditionerIllustration } from "../../illustrations/AirConditionerIllustration";
import { ChatPhone } from "./ChatPhone";

export function FixScene() {
  return (
    <ChatPhone>
      <p className="scene-bubble scene-bubble-repairo scene-appear">Lift the front cover and slide out the filter.</p>
      <div className="scene-bubble scene-bubble-photo scene-appear scene-delay-1">
        <AirConditionerIllustration displayText="E4" showOpenCover highlightLabel="Air filter" />
      </div>
      <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-2">
        Wash it in plain water, dry it, and put it back.
      </p>
      <div className="scene-choices scene-appear scene-delay-3">
        <span>Call me</span>
        <span className="scene-choice-picked">Show me on video</span>
      </div>
    </ChatPhone>
  );
}
