import type { ComponentType } from "react";
import { repairSteps } from "../../content";
import { DiagnoseScene } from "./DiagnoseScene";
import { FixScene } from "./FixScene";
import { FollowUpScene } from "./FollowUpScene";
import { SpeakScene } from "./SpeakScene";
import { TechnicianScene } from "./TechnicianScene";
import { useScrollStep } from "./use-scroll-step";

const scenes: ComponentType[] = [SpeakScene, DiagnoseScene, FixScene, TechnicianScene, FollowUpScene];

function sceneForStep(index: number): ComponentType {
  const scene = scenes[index];
  if (scene === undefined) {
    throw new Error(`No preview scene for step ${index + 1}`);
  }
  return scene;
}

export function WorkingPreview() {
  const { containerRef, activeIndex, scrollToStep } = useScrollStep(repairSteps.length);
  const ActiveScene = sceneForStep(activeIndex);

  return (
    <div className="working-scroll" ref={containerRef} style={{ height: `${repairSteps.length * 80 + 40}vh` }}>
      <div className="working-sticky">
        <div className="working-preview">
          <ol className="working-steps">
            {repairSteps.map((step, index) => (
              <li key={step.title}>
                <button
                  type="button"
                  className={`working-step ${index === activeIndex ? "is-active" : ""} ${index < activeIndex ? "is-done" : ""}`}
                  onClick={() => scrollToStep(index)}
                  aria-current={index === activeIndex ? "step" : undefined}
                >
                  <span className="working-step-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="working-step-text">
                    <strong>{step.title}</strong>
                    <span>{step.text}</span>
                  </span>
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
      </div>
    </div>
  );
}
