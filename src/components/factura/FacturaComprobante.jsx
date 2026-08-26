import { formatMoney } from "../../utils/formatters";
import { BUSINESS_INFO } from "../../config/business";
import { C } from "../../styles/theme";
import {
  facturaCliente,
  facturaVehiculo,
  facturaItems,
  nombreProductoItem,
  codigoProductoItem,
  fechaFactura,
} from "./facturaUtils";

export default function FacturaComprobante({ factura }) {
  if (!factura) return null;

  const cliente = facturaCliente(factura);
  const vehiculo = facturaVehiculo(factura);
  const items = facturaItems(factura);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", paddingBottom: 14, borderBottom: `2px solid ${C.ink}` }}>
        <div>
          <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 26, color: C.ink }}>{BUSINESS_INFO.nombre}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.red, textTransform: "uppercase" }}>{BUSINESS_INFO.subtitulo}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 5 }}>{BUSINESS_INFO.sucursal}</div>
          {BUSINESS_INFO.rnc && (
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 3 }}>
              RNC: {BUSINESS_INFO.rnc}
            </div>
          )}
          {BUSINESS_INFO.telefono && (
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
              Tel.: {BUSINESS_INFO.telefono}
            </div>
          )}
          {BUSINESS_INFO.direccion && (
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
              {BUSINESS_INFO.direccion}
            </div>
          )}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 12, color: C.ink }}>FACTURA</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 16, color: C.red, marginTop: 3 }}>{factura.numero_factura || "—"}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 3 }}>{fechaFactura(factura)}</div>
        </div>
      </div>

      <div className="gx-receipt-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
        <div style={{ padding: 14, background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub, textTransform: "uppercase", marginBottom: 7 }}>Cliente</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink }}>{cliente.nombre_completo || "—"}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 4 }}>Tel.: {cliente.telefono || "—"}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Cédula/RNC: {cliente.cedula_rnc || "—"}</div>
        </div>

        <div style={{ padding: 14, background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub, textTransform: "uppercase", marginBottom: 7 }}>Vehículo</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink }}>{`${vehiculo.marca || ""} ${vehiculo.modelo || ""}`.trim() || "—"}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 4 }}>Tipo: {vehiculo.tipo || "—"}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Placa: {vehiculo.placa || "—"}</div>
        </div>
      </div>

      <div className="gx-table-scroll">
        <div className="gx-receipt-table" style={{ display: "grid", gridTemplateColumns: "100px 1fr 70px 110px 110px", gap: 8, padding: 10, background: C.ink, borderRadius: 6 }}>
          {["CÓDIGO", "PRODUCTO / SERVICIO", "CANT.", "P. UNIT.", "TOTAL"].map((h, i) => (
            <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.white, textAlign: i >= 2 ? "right" : "left" }}>{h}</span>
          ))}
        </div>
        {items.map((item, index) => (
          <div key={`${item.id || item.producto_id || index}`} className="gx-receipt-table" style={{ display: "grid", gridTemplateColumns: "100px 1fr 70px 110px 110px", gap: 8, padding: "11px 10px", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub }}>{codigoProductoItem(item)}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 11, color: C.ink }}>{nombreProductoItem(item)}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink, textAlign: "right" }}>{item.cantidad}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink, textAlign: "right" }}>{formatMoney(item.precio_unitario)}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink, textAlign: "right" }}>{formatMoney(item.subtotal_item ?? (Number(item.cantidad || 0) * Number(item.precio_unitario || 0)))}</span>
          </div>
        ))}
      </div>

      <div style={{ alignSelf: "flex-end", width: "100%", maxWidth: 340, display: "flex", flexDirection: "column", gap: 7 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Subtotal sin ITBIS:</span>
          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>{formatMoney(factura.subtotal)}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>ITBIS incluido (18%):</span>
          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>{formatMoney(factura.impuesto)}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${C.border}`, paddingTop: 9 }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 14, color: C.ink }}>Total pagado:</span>
          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 18, color: C.red }}>{formatMoney(factura.total)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Estado:</span>
          <strong style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 10,
            color: factura.estado === "pagada" ? C.green : factura.estado === "pendiente" ? C.orange : C.ink,
            textTransform: "uppercase",
          }}>
            {(factura.estado || "—").replaceAll("_", " ")}
          </strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Monto pagado:</span>
          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.green }}>
            {formatMoney(factura.monto_pagado ?? (factura.estado === "pagada" ? factura.total : 0))}
          </strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Saldo pendiente:</span>
          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: Number(factura.saldo_pendiente || 0) > 0 ? C.orange : C.green }}>
            {formatMoney(factura.saldo_pendiente ?? (factura.estado === "pagada" ? 0 : factura.total))}
          </strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Método de pago:</span>
          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink, textTransform: "capitalize" }}>
            {factura.estado === "pendiente" ? "Pendiente de pago" : (factura.metodo_pago || "—")}
          </strong>
        </div>
      </div>

      {Array.isArray(factura.pagos_factura) && factura.pagos_factura.length > 0 && (
        <div style={{ padding: 14, background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink, marginBottom: 10 }}>
            Historial de Pagos / Abonos
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "150px 1fr 120px 110px", gap: 8, padding: "8px 10px", background: C.ink, borderRadius: 5 }}>
            {["FECHA / HORA", "DETALLE", "MÉTODO", "MONTO"].map((h, i) => (
              <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.white, textAlign: i === 3 ? "right" : "left" }}>
                {h}
              </span>
            ))}
          </div>

          {[...factura.pagos_factura]
            .sort((a, b) => new Date(a.creado_en || 0) - new Date(b.creado_en || 0))
            .map((pago, index) => (
              <div
                key={pago.id || `${pago.creado_en}-${index}`}
                style={{ display: "grid", gridTemplateColumns: "150px 1fr 120px 110px", gap: 8, padding: "9px 10px", borderBottom: `1px solid ${C.border}` }}
              >
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                  {pago.creado_en ? new Date(pago.creado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" }) : "—"}
                </span>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{pago.nota || "Pago / abono"}</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, textTransform: "capitalize" }}>{pago.metodo_pago || "—"}</span>
                <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.green, textAlign: "right" }}>{formatMoney(pago.monto)}</strong>
              </div>
            ))}
        </div>
      )}

      {factura.notas && (
        <div style={{ padding: 14, background: C.orangeBg, borderRadius: 8, border: `1px solid #FFD7A8` }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink, marginBottom: 6 }}>Notas del Mecánico</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, lineHeight: 1.5, color: C.sub, whiteSpace: "pre-wrap" }}>{factura.notas}</div>
        </div>
      )}

      <div style={{ textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
        {BUSINESS_INFO.mensajePie}
      </div>
    </div>
  );
}
