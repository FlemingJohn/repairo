import { ChatPhone } from "./ChatPhone";

export function TechnicianScene() {
  return (
    <ChatPhone>
      <p className="scene-bubble scene-bubble-repairo scene-appear">This one needs a technician.</p>
      <div className="scene-bubble scene-bubble-repairo scene-tech-card scene-appear scene-delay-1">
        <span className="scene-tech-avatar" aria-hidden="true">
          K
        </span>
        <span>
          <strong>Karthik · AC specialist</strong>
          <small>Arriving 10:15 · Ticket RP-1043</small>
        </span>
      </div>
      <p className="scene-bubble scene-bubble-repairo scene-appear scene-delay-2">
        He is carrying the <strong>temperature sensor</strong>, so it is fixed on the first visit.
      </p>
    </ChatPhone>
  );
}
