import { C } from "../../styles/theme";

export default function PageHeader({ title, subtitle, right }) {
  return (
    <div
      className="gx-page-header"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 32px",
        background: C.white,
        borderBottom: `1px solid ${C.border}`,
      }}
    >
      <div>
        <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 24, color: C.ink }}>{title}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: C.sub, marginTop: 4 }}>{subtitle}</div>
      </div>
      {right}
    </div>
  );
}
