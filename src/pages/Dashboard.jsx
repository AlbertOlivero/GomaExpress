import { ShieldAlert, ArrowUpRight, ArrowDownRight, ArrowRight, FilePlus, UserPlus, Box } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle } from "../styles/theme";

function formatMoney(value) {
  return `RD$ ${Number(value || 0).toLocaleString("es-DO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const METRICS = [
  { label: "VENTAS DEL DÍA", value: "RD$ 0.00", trend: "0 pagadas", up: true },
  { label: "FACTURAS GENERADAS", value: "0", trend: "hoy", up: true },
  { label: "FACTURAS PENDIENTES", value: "0", trend: "al día", up: true },
  { label: "FACTURAS PAGADAS", value: "0", trend: "hoy", up: true },
];

const WEEKLY_BARS = [
  { day: "Lun", h: 68 },
  { day: "Mar", h: 90 },
  { day: "Mie", h: 56 },
  { day: "Jue", h: 104 },
  { day: "Vie", h: 136 },
  { day: "Sab", h: 148 },
  { day: "Dom", h: 30 },
];

const STOCK_ALERTS = [];

const QUICK_ACTIONS = [
  { icon: FilePlus, title: "Nueva Factura", sub: "Atender un nuevo vehículo" },
  { icon: UserPlus, title: "Nuevo Cliente", sub: "Registrar vehículo y datos" },
  { icon: Box, title: "Nuevo Producto", sub: "Entrada de mercancía al almacén" },
];

export default function DashboardScreen({ setActive }) {
  const maxH = Math.max(...WEEKLY_BARS.map((b) => b.h));
  const [metrics, setMetrics] = useState(METRICS);
  const [alerts, setAlerts] = useState(STOCK_ALERTS);
  const [periodoDashboard, setPeriodoDashboard] = useState("hoy");
  const [cargandoMetricas, setCargandoMetricas] = useState(false);

  const hoy = new Date();
  const fechaHoy = hoy.toLocaleDateString("es-DO");

  useEffect(() => {
    async function cargarMetricas() {
      setCargandoMetricas(true);

      const ahora = new Date();
      let inicio;
      let etiquetaPeriodo;

      if (periodoDashboard === "hoy") {
        inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
        etiquetaPeriodo = "hoy";
      } else if (periodoDashboard === "mes") {
        inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
        etiquetaPeriodo = "este mes";
      } else {
        inicio = new Date(ahora.getFullYear(), 0, 1);
        etiquetaPeriodo = "este año";
      }

      const { data: facturasPeriodo, error: errorFacturas } = await supabase
        .from("facturas")
        .select("id, total, estado, saldo_pendiente, creado_en")
        .gte("creado_en", inicio.toISOString());

      if (!errorFacturas && facturasPeriodo) {
        const pagadas = facturasPeriodo.filter((f) => f.estado === "pagada");
        const pendientes = facturasPeriodo.filter(
          (f) => f.estado === "pendiente" || f.estado === "abono_parcial"
        );

        const ventasPagadas = pagadas.reduce((s, f) => s + Number(f.total || 0), 0);
        const montoPendiente = pendientes.reduce(
          (s, f) => s + Number(f.saldo_pendiente ?? f.total ?? 0),
          0
        );

        setMetrics([
          {
            label: `VENTAS ${etiquetaPeriodo.toUpperCase()}`,
            value: formatMoney(ventasPagadas),
            trend: `${pagadas.length} pagada${pagadas.length === 1 ? "" : "s"}`,
            up: true,
          },
          {
            label: "FACTURAS GENERADAS",
            value: String(facturasPeriodo.length),
            trend: etiquetaPeriodo,
            up: true,
          },
          {
            label: "FACTURAS PENDIENTES",
            value: String(pendientes.length),
            trend: pendientes.length > 0 ? formatMoney(montoPendiente) : "al día",
            up: pendientes.length === 0,
          },
          {
            label: "FACTURAS PAGADAS",
            value: String(pagadas.length),
            trend: etiquetaPeriodo,
            up: true,
          },
        ]);
      }

      const { data: productos } = await supabase.from("productos").select("*");
      if (productos) {
        const bajos = productos
          .filter((p) => Number(p.stock_actual) <= Number(p.stock_minimo))
          .slice(0, 5)
          .map((p) => ({ name: p.nombre, cat: p.aplica_a, qty: p.stock_actual }));
        setAlerts(bajos);
      }

      setCargandoMetricas(false);
    }

    cargarMetricas();
  }, [periodoDashboard]);

  return (
    <>
      <PageHeader
        title="Panel de Control General"
        subtitle="Resumen de operaciones del taller y ventas."
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <div style={{ display: "flex", gap: 6, padding: 4, background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
              {[
                ["hoy", "Día"],
                ["mes", "Mes"],
                ["anio", "Año"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setPeriodoDashboard(value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 6,
                    border: "none",
                    cursor: "pointer",
                    background: periodoDashboard === value ? C.red : "transparent",
                    color: periodoDashboard === value ? C.white : C.ink,
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 11,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ background: C.red, borderRadius: 6, padding: "7px 12px" }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>
                {fechaHoy}
              </span>
            </div>
          </div>
        }
      />

      <div className="gx-screen-pad" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 24 }}>
        {/* Metrics */}
        <div className="gx-dashboard-metrics" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {metrics.map((m) => (
            <div key={m.label} style={{ ...cardStyle, flex: "1 1 240px", padding: 20, display: "flex", flexDirection: "column", gap: 12, opacity: cargandoMetricas ? 0.65 : 1 }}>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.sub, textTransform: "uppercase" }}>{m.label}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "nowrap" }}>
                <div
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 800,
                    fontSize: 24,
                    lineHeight: 1.1,
                    color: C.ink,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    letterSpacing: "-0.3px",
                  }}
                >
                  {cargandoMetricas ? "..." : m.value}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  {m.up ? <ArrowUpRight size={14} color={C.green} /> : <ArrowDownRight size={14} color={C.red} />}
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: m.up ? C.green : C.red }}>{m.trend}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div className="gx-dashboard-row" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <div style={{ ...cardStyle, flex: "1 1 400px", padding: 20 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink, marginBottom: 16 }}>Ventas Semanales (RD$)</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: 170 }}>
              {WEEKLY_BARS.map((b) => (
                <div key={b.day} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 24, height: (b.h / maxH) * 150, background: C.red, borderRadius: "4px 4px 0 0" }} />
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.sub }}>{b.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...cardStyle, flex: "1 1 400px", padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldAlert size={18} color={C.orange} />
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink }}>Alertas de Inventario Bajo</span>
              </div>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.orange, textTransform: "uppercase" }}>Acción Requerida</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {alerts.length === 0 && (
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Sin alertas de inventario bajo.</span>
              )}
              {alerts.map((a) => (
                <div key={a.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: C.bg, borderRadius: 8 }}>
                  <div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{a.name}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Categoría: {a.cat}</div>
                  </div>
                  <div style={{ background: C.orangeBg, borderRadius: 6, padding: "4px 8px" }}>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.orange }}>{a.qty} uds</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink, marginBottom: 12 }}>Acciones Rápidas del Taller</div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {QUICK_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <div
                  className="gx-quick-action"
                  key={a.title}
                  onClick={() => setActive(a.title === "Nueva Factura" ? "facturacion" : a.title === "Nuevo Cliente" ? "clientes" : "inventario")}
                  style={{ ...cardStyle, border: `1px solid ${C.border}`, flex: "1 1 280px", padding: 18, display: "flex", alignItems: "center", gap: 16, cursor: "pointer" }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 8, background: C.red, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={22} color={C.white} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink }}>{a.title}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>{a.sub}</div>
                  </div>
                  <ArrowRight size={16} color="#9E9E9E" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   PANTALLA 2: FACTURACIÓN
--------------------------------------------------------- */
const ITBIS_RATE = 0.18;

