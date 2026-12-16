import type { ComponentType } from "react";
import { repairSteps } from "../../content";
import { DiagnoseScene } from "./DiagnoseScene";
import { FixScene } from "./FixScene";
import { FollowUpScene } from "./FollowUpScene";
import { SpeakScene } from "./SpeakScene";
import { TechnicianScene } from "./TechnicianScene";
import { useAutoAdvance } from "./use-auto-advance";

const stepDurationMs = 6000;
const scenes: ComponentType[] = [SpeakScene, DiagnoseScene, FixScene, TechnicianScene, FollowUpScene];

function sceneForStep(index: number): ComponentType {
  const scene = scenes[index];
  if (scene === undefined) {
    throw new Error(`No preview scene for step ${index + 1}`);
  }
  return scene;
}

export function WorkingPreview() {
  const { activeIndex, isPaused, isMotionReduced, selectStep, pause, resume } = useAutoAdvance(
    repairSteps.length,
    stepDurationMs,
  );
  const ActiveScene = sceneForStep(activeIndex);

  return (
    <div
      className={`working-preview ${isPaused ? "is-paused" : ""} ${isMotionReduced ? "is-still" : ""}`}
      onMouseEnter={pause}
      onMouseLeave={resume}
    >
      <ol className="working-steps">
        {repairSteps.map((step, index) => (
          <li key={step.title}>
            <button
              type="button"
              className={`working-step ${index === activeIndex ? "is-active" : ""} ${index < activeIndex ? "is-done" : ""}`}
              onClick={() => selectStep(index)}
              aria-current={index === activeIndex ? "step" : undefined}
            >
              <span className="working-step-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="working-step-text">
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </span>
              {index === activeIndex && (
                <span
                  key={activeIndex}
                  className="working-step-progress"
                  style={{ animationDuration: `${stepDurationMs}ms` }}
                  aria-hidden="true"
                />
              )}
            </button>
          </li>
        ))}
      </ol>
      <div className="working-stage" aria-live="polite">
        <div className="working-stage-label">
          Step {activeIndex + 1} of {repairSteps.length}
        </div>
        <ActiveScene key={activeIndex} />
      </div>
    </div>
  );
}
