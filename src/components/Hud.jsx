import React from "react";

export default function Hud() {
  return (
    <div className="hud" aria-hidden="true">
      <div className="hud__line hud__line--top" />
      <div className="hud__line hud__line--bottom" />
      <span className="hud__corner" style={{ top: 54, left: 24 }}>
        OBSERVATION_DECK
      </span>
      <span className="hud__corner" style={{ top: 54, right: 24 }}>
        SYS.CHECK — OK
      </span>
      <span className="hud__corner" style={{ bottom: 46, left: 24 }}>
        FIELD.INT 0.97
      </span>
      <span className="hud__corner" style={{ bottom: 46, right: 24 }}>
        51.5072°N — 0.1276°W
      </span>
    </div>
  );
}
