import { Calendar } from "lucide-react";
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

export default function ReportesScreen() {
  const [period, setPeriod] = useState("Este Mes");
  const [loading, setLoading] = useState(true);
  const [facturas, setFacturas] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function cargarReportes() {
      setLoading(true);
      setError(null);

      const ahora = new Date();
      let inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

      if (period === "Hoy") {
        inicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
      } else if (period === "Esta Semana") {
        inicio = new Date(ahora);
        const dia = inicio.getDay();
        const diferencia = dia === 0 ? 6 : dia - 1;
        inicio.setDate(inicio.getDate() - diferencia);
        inicio.setHours(0, 0, 0, 0);
      } else if (period === "Este Año") {
        inicio = new Date(ahora.getFullYear(), 0, 1);
      }

      const { data: fData, error: fError } = await supabase
        .from("facturas")
        .select("id, total, subtotal, impuesto, creado_en, estado")
        .gte("creado_en", inicio.toISOString())
        .order("creado_en", { ascending: true });

      if (fError) {
        setError(fError.message);
        setLoading(false);
        return;
      }

      const facturaIds = (fData || []).map((f) => f.id);
      let iData = [];

      if (facturaIds.length > 0) {
        const { data, error: iError } = await supabase
          .from("factura_items")
          .select("factura_id, producto_id, descripcion_servicio, cantidad, precio_unitario, subtotal_item, productos(nombre)")
          .in("factura_id", facturaIds);

        if (iError) {
          setError(iError.message);
          setLoading(false);
          return;
        }
        iData = data || [];
      }

      setFacturas(fData || []);
      setItems(iData);
      setLoading(false);
    }

    cargarReportes();
  }, [period]);

  const ventas = facturas.reduce((sum, f) => sum + Number(f.total || 0), 0);
  const unidades = items.reduce((sum, i) => sum + Number(i.cantidad || 0), 0);
  const ticketPromedio = facturas.length ? ventas / facturas.length : 0;

  const topProducts = Object.values(
    items.reduce((acc, item) => {
      const nombre = item.productos?.nombre || item.descripcion_servicio || "Producto";
      if (!acc[nombre]) acc[nombre] = { name: nombre, units: 0, sales: 0 };
      acc[nombre].units += Number(item.cantidad || 0);
      acc[nombre].sales += Number(item.subtotal_item || 0);
      return acc;
    }, {})
  )
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  const maxUnits = Math.max(...topProducts.map((p) => p.units), 1);

  const serviceGroups = Object.values(
    items.reduce((acc, item) => {
      const nombre = item.productos?.nombre || item.descripcion_servicio || "Servicio";
      if (!acc[nombre]) acc[nombre] = { label: nombre, value: 0 };
      acc[nombre].value += Number(item.subtotal_item || 0);
      return acc;
    }, {})
  ).sort((a, b) => b.value - a.value).slice(0, 5);

  const maxService = Math.max(...serviceGroups.map((s) => s.value), 1);

  return (
    <>
      <PageHeader
        title="Reportes y Estadísticas"
        subtitle="Analice ventas, productos y servicios a partir de las facturas reales."
        right={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={14} color={C.sub} />
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.ink }}>{period}</span>
          </div>
        }
      />

      <div className="gx-screen-pad" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {["Hoy", "Esta Semana", "Este Mes", "Este Año"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              style={{
                padding: "10px 18px",
                borderRadius: 8,
                cursor: "pointer",
                background: period === p ? C.red : C.white,
                border: period === p ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                fontFamily: "Inter, sans-serif",
                fontWeight: period === p ? 700 : 500,
                fontSize: 13,
                color: period === p ? C.white : C.ink,
              }}
            >
              {p}
            </button>
          ))}
        </div>

        {error && (
          <div style={{ ...cardStyle, padding: 16, background: C.redBg, color: C.red, fontFamily: "Inter, sans-serif", fontSize: 13 }}>
            Error cargando reportes: {error}
          </div>
        )}

        <div className="gx-dashboard-row" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {[
            ["VENTAS", formatMoney(ventas), `${facturas.length} factura(s)`],
            ["FACTURAS", facturas.length, "periodo seleccionado"],
            ["UNIDADES", unidades, "productos/servicios"],
            ["TICKET PROMEDIO", formatMoney(ticketPromedio), "por factura"],
          ].map(([label, value, sub]) => (
            <div key={label} style={{ ...cardStyle, flex: "1 1 220px", padding: 20 }}>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.sub }}>{label}</div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 25, color: C.ink, marginTop: 8 }}>
                {loading ? "..." : value}
              </div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 4 }}>{sub}</div>
            </div>
          ))}
        </div>

        <div className="gx-dashboard-row" style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <div style={{ ...cardStyle, flex: "1 1 480px", padding: 20 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink, marginBottom: 18 }}>Productos / Servicios más vendidos</div>
            {loading && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Cargando...</div>}
            {!loading && topProducts.length === 0 && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>No hay ventas en este periodo.</div>}
            {!loading && topProducts.map((p, index) => (
              <div key={p.name} style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>#{index + 1} {p.name}</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.red }}>{p.units} uds</span>
                </div>
                <div style={{ height: 8, background: C.border, borderRadius: 4 }}>
                  <div style={{ height: 8, width: `${(p.units / maxUnits) * 100}%`, background: C.red, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ ...cardStyle, flex: "1 1 360px", padding: 20 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink, marginBottom: 18 }}>Ventas por producto / servicio</div>
            {loading && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Cargando...</div>}
            {!loading && serviceGroups.length === 0 && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Sin datos.</div>}
            {!loading && serviceGroups.map((s) => (
              <div key={s.label} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 5 }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>{s.label}</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>{formatMoney(s.value)}</span>
                </div>
                <div style={{ height: 7, background: C.border, borderRadius: 4 }}>
                  <div style={{ height: 7, width: `${(s.value / maxService) * 100}%`, background: C.orange, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="gx-card-mobile" style={{ ...cardStyle, padding: 20 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink, marginBottom: 12 }}>Últimas facturas del periodo</div>
          {loading && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Cargando...</div>}
          {!loading && facturas.length === 0 && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>No hay facturas.</div>}
          {!loading && facturas.slice(-10).reverse().map((f) => (
            <div key={f.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.border}`, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.red }}>Factura #{f.id}</span>
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>{new Date(f.creado_en).toLocaleDateString("es-DO")}</span>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>{formatMoney(f.total)}</span>
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: f.estado === "pagada" ? C.green : C.orange }}>{f.estado || "—"}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   APP
--------------------------------------------------------- */

