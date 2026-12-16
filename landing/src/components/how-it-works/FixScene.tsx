import { AirConditionerIllustration } from "../../illustrations/AirConditionerIllustration";

export function FixScene() {
  return (
    <div className="scene scene-fix">
      <div className="scene-camera">
        <span className="scene-camera-live">LIVE</span>
        <AirConditionerIllustration displayText="E4" showOpenCover highlightLabel="Air filter" />
      </div>
      <p className="scene-caption">
        <span className="scene-typing">Slide out the filter in the box and wash it in plain water.</span>
      </p>
    </div>
  );
}
