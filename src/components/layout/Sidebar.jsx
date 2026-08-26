import { Gauge, Receipt, CircleDot, Users, BarChart3, Wrench, UserRoundPlus, X, History, WalletCards } from "lucide-react";
import { C } from "../../styles/theme";

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Gauge , roles: ["administrador", "cajero"]},
  { id: "facturacion", label: "Facturación", icon: Receipt , roles: ["administrador", "cajero"]},
  { id: "facturas", label: "Facturas", icon: History , roles: ["administrador", "cajero"]},
  { id: "caja", label: "Caja", icon: WalletCards , roles: ["administrador", "cajero"]},
  { id: "inventario", label: "Inventario", icon: CircleDot , roles: ["administrador", "cajero"]},
  { id: "servicios", label: "Servicios", icon: Wrench , roles: ["administrador", "cajero"]},
  { id: "clientes", label: "Clientes", icon: Users , roles: ["administrador", "cajero"]},
  { id: "usuarios", label: "Usuarios", icon: UserRoundPlus , roles: ["administrador"]},
  { id: "reportes", label: "Reportes", icon: BarChart3 , roles: ["administrador"]},
];

/* ---------------------------------------------------------
   SIDEBAR (compartido entre pantallas)
--------------------------------------------------------- */


export default function Sidebar({ active, setActive, perfil, onLogout, collapsed, setCollapsed }) {
  return (
    <div
      className={`gx-sidebar ${collapsed ? "gx-sidebar-collapsed" : ""}`}
      style={{
        width: collapsed ? 82 : 260,
        minWidth: collapsed ? 82 : 260,
        height: "100vh",
        position: "sticky",
        top: 0,
        alignSelf: "flex-start",
        overflowY: "auto",
        overflowX: "hidden",
        background: C.sidebarBg,
        borderRight: `1px solid ${C.sidebarBorder}`,
        display: "flex",
        flexDirection: "column",
        padding: collapsed ? "18px 12px" : "18px 14px",
        gap: 28,
        boxSizing: "border-box",
        transition: "width 180ms ease, min-width 180ms ease, padding 180ms ease",
        zIndex: 50,
      }}
    >
      {/* Brand — la X roja también controla el menú */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          width: "100%",
        }}
      >
        <button
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? "Mostrar menú" : "Ocultar menú"}
          aria-label={collapsed ? "Mostrar menú" : "Ocultar menú"}
          style={{
            width: 40,
            height: 40,
            minWidth: 40,
            borderRadius: 999,
            border: "none",
            padding: 0,
            background: C.red,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
            transition: "transform 160ms ease, filter 160ms ease",
          }}
          className="gx-brand-toggle"
        >
          <X size={20} color={C.white} strokeWidth={2.5} />
        </button>

        {!collapsed && (
          <div style={{ marginLeft: 12, minWidth: 0 }}>
            <div
              style={{
                fontFamily: "Gabarito, sans-serif",
                fontWeight: 800,
                fontSize: 20,
                color: C.white,
                lineHeight: 1.05,
                whiteSpace: "nowrap",
              }}
            >
              GOMAEXPRESS
            </div>
            <div
              style={{
                marginTop: 3,
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: 10,
                color: C.red,
                textTransform: "uppercase",
                letterSpacing: 0.45,
                whiteSpace: "nowrap",
              }}
            >
              EXPRESS SERVICE
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="gx-sidebar-nav" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {NAV_ITEMS
          .filter((item) => !item.roles || item.roles.includes(perfil?.rol))
          .map((item) => {
          const isActive = active === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              title={collapsed ? item.label : undefined}
              onClick={() => {
                setActive(item.id);
                if (typeof window !== "undefined" && window.innerWidth <= 820) {
                  setCollapsed(true);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: collapsed ? 0 : 14,
                justifyContent: collapsed ? "center" : "flex-start",
                padding: collapsed ? "12px 10px" : "12px 16px",
                borderRadius: 10,
                background: isActive ? C.navActiveBg : "transparent",
                border: isActive ? `1px solid ${C.sidebarBorder}` : "1px solid transparent",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                boxSizing: "border-box",
              }}
            >
              <Icon size={20} color={isActive ? C.red : C.navMuted} strokeWidth={2} />
              {!collapsed && (
                <span
                  style={{
                    flex: 1,
                    fontFamily: "Inter, sans-serif",
                    fontWeight: isActive ? 600 : 500,
                    fontSize: 15,
                    color: isActive ? C.white : C.navMuted,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </span>
              )}
              {!collapsed && isActive && (
                <div style={{ width: 4, height: 16, borderRadius: 2, background: C.red }} />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        className="gx-sidebar-footer"
        style={{
          marginTop: "auto",
          paddingTop: 20,
          borderTop: `1px solid ${C.sidebarBorder}`,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "flex-start",
            gap: 12,
            width: "100%",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              background: "#3A3A3A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
            title={collapsed ? `${perfil?.nombre || "Usuario"} - ${perfil?.rol === "administrador" ? "Administrador" : "Cajero"}` : undefined}
          >
            <Wrench size={16} color={C.navMuted} />
          </div>

          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 13,
                  color: C.white,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {perfil?.nombre || "Usuario"}
              </div>
              <div
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 500,
                  fontSize: 11,
                  color: C.navMuted,
                }}
              >
                {perfil?.rol === "administrador" ? "Administrador" : "Cajero"} • v2
              </div>
            </div>
          )}
        </div>

        <button
          className="gx-logout-btn"
          onClick={onLogout}
          title={collapsed ? "Cerrar sesión" : undefined}
          style={{
            width: "100%",
            padding: collapsed ? "10px 8px" : "10px 12px",
            background: "#1C1C1C",
            color: C.white,
            border: `1px solid ${C.sidebarBorder}`,
            borderRadius: 8,
            cursor: "pointer",
            fontFamily: "Inter, sans-serif",
            fontWeight: 800,
            fontSize: 11,
          }}
        >
          {collapsed ? "↪" : "CERRAR SESIÓN"}
        </button>
      </div>
    </div>
  );
}

