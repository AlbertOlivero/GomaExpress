// Diseño central de GomaExpress.
// Cambia colores o estilos base aquí y se reflejarán en toda la app.

export const C = {
  bg: "#F5F5F5",
  sidebarBg: "#121212",
  sidebarBorder: "#2E2E2E",
  navActiveBg: "#1C1C1C",
  navMuted: "#B0B0B0",
  red: "#D32F2F",
  ink: "#1C1C1C",
  sub: "#5C5C5C",
  border: "#E0E0E0",
  white: "#FFFFFF",
  green: "#2E7D32",
  greenBg: "#E8F5E9",
  orange: "#FF6D00",
  orangeBg: "#FFF3E0",
  redBg: "#FFEBEE",
};

export const cardStyle = {
  background: C.white,
  boxShadow: "0px 4px 16px rgba(0,0,0,0.05)",
  borderRadius: 12,
};


export function inputStyle() {
  return {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    background: C.bg,
    border: `1px solid ${C.border}`,
    borderRadius: 7,
    outline: "none",
    fontFamily: "Inter, sans-serif",
    fontSize: 13,
    color: C.ink,
  };
}

export function labelStyle() {
  return {
    display: "block",
    fontFamily: "Inter, sans-serif",
    fontWeight: 600,
    fontSize: 11,
    color: C.sub,
    marginBottom: 6,
  };
}
