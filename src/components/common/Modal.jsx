import { X } from "lucide-react";
import { C } from "../../styles/theme";

export default function Modal({ title, subtitle, onClose, children, width = 620 }) {
  return (
    <div
      className="gx-modal-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        boxSizing: "border-box",
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="gx-modal-panel"
        style={{
          width: "100%",
          maxWidth: width,
          maxHeight: "90vh",
          overflowY: "auto",
          background: C.white,
          borderRadius: 14,
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
      >
        <div className="gx-modal-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: 20, borderBottom: `1px solid ${C.border}` }}>
          <div>
            <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 20, color: C.ink }}>{title}</div>
            {subtitle && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub, marginTop: 4 }}>{subtitle}</div>}
          </div>
          <button
            onClick={onClose}
            style={{
              border: "none",
              background: C.bg,
              borderRadius: 7,
              padding: 8,
              cursor: "pointer",
            }}
          >
            <X size={16} color={C.ink} />
          </button>
        </div>
        <div className="gx-modal-body" style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}
