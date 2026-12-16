import { AirConditionerIllustration } from "../../illustrations/AirConditionerIllustration";

const findings = [
  { label: "Error code", value: "E4 — blocked airflow" },
  { label: "Warranty", value: "Valid till Mar 2027" },
  { label: "Likely part", value: "None needed" },
];

export function DiagnoseScene() {
  return (
    <div className="scene scene-diagnose">
      <div className="scene-scan">
        <AirConditionerIllustration displayText="E4" showOpenCover={false} highlightLabel={null} />
        <span className="scene-scan-line" aria-hidden="true" />
      </div>
      <dl className="scene-findings">
        {findings.map((finding, index) => (
          <div key={finding.label} className={`scene-appear scene-delay-${index + 1}`}>
            <dt>{finding.label}</dt>
            <dd>{finding.value}</dd>
          </div>
        ))}
        <div className="scene-meter scene-appear scene-delay-4">
          <dt>Customer can fix it</dt>
          <dd>
            <span className="scene-meter-track">
              <span className="scene-meter-fill" />
            </span>
            98%
          </dd>
        </div>
      </dl>
    </div>
  );
}
