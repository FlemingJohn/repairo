import { ChatPhone } from "./ChatPhone";

export function DiagnoseScene() {
  return (
    <ChatPhone>
      <p className="scene-bubble scene-bubble-repairo scene-appear">Let me check the code and your warranty…</p>
      <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-1">
        <strong>E4</strong> means a blocked air filter.
      </p>
      <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-2">
        Your AC is under warranty till <strong>March 2027</strong>.
      </p>
      <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-3">
        Good news — you can fix this yourself in two minutes.
      </p>
    </ChatPhone>
  );
}
