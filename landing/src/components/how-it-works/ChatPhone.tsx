import type { ReactNode } from "react";

export function ChatPhone({ children }: { children: ReactNode }) {
  return (
    <div className="scene-phone">
      <div className="scene-phone-header">
        <span className="phone-avatar" aria-hidden="true">
          R
        </span>
        <span>
          <strong>Repairo</strong>
          <small>replies in your language</small>
        </span>
      </div>
      <div className="scene-phone-messages">{children}</div>
    </div>
  );
}
