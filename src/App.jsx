import React, { useState, useEffect } from "react";
import {
  Gauge, Receipt, CircleDot, Users, BarChart3, Search, Wrench, History, Eye,
  Printer, Share2, ShieldAlert, FilePlus, UserPlus, Box, ArrowUpRight,
  ArrowDownRight, ArrowRight, Calendar, Car, Bike, X, Plus, Save, RefreshCw, Trash2, CheckCircle2, AlertCircle, PackagePlus, UserRoundPlus, Pencil,
  WalletCards, Banknote, CreditCard, Landmark, LockKeyhole, UnlockKeyhole, MinusCircle,
} from "lucide-react";
import { supabase } from "./supabaseClient";

/* ---------------------------------------------------------
   TOKENS DE DISEÑO (tomados del CSS exportado desde Figma)
--------------------------------------------------------- */
const C = {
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

const cardStyle = {
  background: C.white,
  boxShadow: "0px 4px 16px rgba(0,0,0,0.05)",
  borderRadius: 12,
};


function inputStyle() {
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

function labelStyle() {
  return {
    display: "block",
    fontFamily: "Inter, sans-serif",
    fontWeight: 600,
    fontSize: 11,
    color: C.sub,
    marginBottom: 6,
  };
}

function Modal({ title, subtitle, onClose, children, width = 620 }) {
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
          <button onClick={onClose} style={{ border: "none", background: C.bg, borderRadius: 7, padding: 8, cursor: "pointer" }}>
            <X size={16} color={C.ink} />
          </button>
        </div>
        <div className="gx-modal-body" style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, placeholder, type = "text", required = false }) {
  return (
    <div>
      <label style={labelStyle()}>
        {label}{required ? " *" : ""}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle()}
      />
    </div>
  );
}

function formatMoney(value) {
  return `RD$ ${Number(value || 0).toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}


const CURRENT_OPERATOR = {
  nombre: "Carlos Mendoza",
  rol: "Operador de Caja",
};

const BUSINESS_INFO = {
  nombre: "GOMAEXPRESS",
  subtitulo: "Express Service",
  sucursal: "Sucursal Principal",
  rnc: "",
  telefono: "",
  direccion: "",
  mensajePie: "Gracias por preferir GomaExpress.",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function facturaCliente(factura) {
  return factura?.clientes || factura?.cliente || {};
}

function facturaVehiculo(factura) {
  return factura?.vehiculos || factura?.vehiculo || {};
}

function facturaItems(factura) {
  return Array.isArray(factura?.factura_items) ? factura.factura_items : [];
}

function nombreProductoItem(item) {
  return item?.productos?.nombre || item?.descripcion_servicio || item?.nombre || "Producto / servicio";
}

function codigoProductoItem(item) {
  return item?.productos?.codigo_sku || item?.codigo_sku || (item?.producto_id ? `PRD-${String(item.producto_id).padStart(4, "0")}` : "SERVICIO");
}

function fechaFactura(factura) {
  if (!factura?.creado_en) return "—";
  return new Date(factura.creado_en).toLocaleString("es-DO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function compartirComprobante(factura) {
  const cliente = facturaCliente(factura);
  const texto = [
    `${BUSINESS_INFO.nombre} - ${factura?.numero_factura || "Factura"}`,
    `Cliente: ${cliente?.nombre_completo || "—"}`,
    `Fecha: ${fechaFactura(factura)}`,
    `Total: ${formatMoney(factura?.total)}`,
    `Método de pago: ${factura?.metodo_pago || "—"}`,
  ].join("\n");

  if (navigator.share) {
    return navigator.share({
      title: `Factura ${factura?.numero_factura || ""}`,
      text: texto,
    }).catch(() => {});
  }

  if (navigator.clipboard) {
    return navigator.clipboard.writeText(texto);
  }
}

function imprimirComprobante(factura) {
  if (!factura) return;

  const cliente = facturaCliente(factura);
  const vehiculo = facturaVehiculo(factura);
  const items = facturaItems(factura);

  const filas = items.map((item) => `
    <tr>
      <td>${escapeHtml(codigoProductoItem(item))}</td>
      <td>${escapeHtml(nombreProductoItem(item))}</td>
      <td style="text-align:center">${escapeHtml(item.cantidad)}</td>
      <td style="text-align:right">${escapeHtml(formatMoney(item.precio_unitario))}</td>
      <td style="text-align:right">${escapeHtml(formatMoney(item.subtotal_item ?? (Number(item.cantidad || 0) * Number(item.precio_unitario || 0))))}</td>
    </tr>
  `).join("");

  const ventana = window.open("", "_blank", "width=900,height=900");
  if (!ventana) {
    alert("El navegador bloqueó la ventana de impresión. Permite ventanas emergentes para imprimir la factura.");
    return;
  }

  ventana.document.write(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(factura.numero_factura || "Factura")}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #1c1c1c; margin: 0; padding: 28px; font-size: 13px; }
          .receipt { max-width: 820px; margin: 0 auto; }
          .header { display: flex; justify-content: space-between; gap: 20px; border-bottom: 2px solid #1c1c1c; padding-bottom: 16px; }
          .brand { font-size: 28px; font-weight: 800; letter-spacing: .3px; }
          .red { color: #D32F2F; }
          .muted { color: #666; }
          .meta { text-align: right; line-height: 1.6; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 18px 0; }
          .box { border: 1px solid #ddd; border-radius: 8px; padding: 14px; }
          .box-title { font-size: 11px; font-weight: 700; color: #666; text-transform: uppercase; margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; }
          th { background: #1c1c1c; color: white; padding: 10px 8px; text-align: left; font-size: 11px; }
          td { padding: 10px 8px; border-bottom: 1px solid #e5e5e5; }
          .totals { margin-left: auto; margin-top: 18px; width: 330px; }
          .total-row { display: flex; justify-content: space-between; padding: 5px 0; }
          .grand { font-size: 20px; font-weight: 800; color: #D32F2F; border-top: 1px solid #ddd; margin-top: 6px; padding-top: 10px; }
          .notes { margin-top: 20px; border: 1px solid #ddd; border-radius: 8px; padding: 14px; white-space: pre-wrap; }
          .footer { margin-top: 28px; text-align: center; color: #666; font-size: 11px; border-top: 1px dashed #bbb; padding-top: 16px; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <div class="header">
            <div>
              <div class="brand">${escapeHtml(BUSINESS_INFO.nombre)}</div>
              <div class="red"><strong>${escapeHtml(BUSINESS_INFO.subtitulo)}</strong></div>
              <div class="muted">${escapeHtml(BUSINESS_INFO.sucursal)}</div>
              ${BUSINESS_INFO.rnc ? `<div class="muted">RNC: ${escapeHtml(BUSINESS_INFO.rnc)}</div>` : ""}
              ${BUSINESS_INFO.telefono ? `<div class="muted">Tel.: ${escapeHtml(BUSINESS_INFO.telefono)}</div>` : ""}
              ${BUSINESS_INFO.direccion ? `<div class="muted">${escapeHtml(BUSINESS_INFO.direccion)}</div>` : ""}
            </div>
            <div class="meta">
              <div><strong>FACTURA</strong></div>
              <div class="red"><strong>${escapeHtml(factura.numero_factura || "—")}</strong></div>
              <div>${escapeHtml(fechaFactura(factura))}</div>
              <div>Estado: ${escapeHtml(factura.estado || "—")}</div>
            </div>
          </div>

          <div class="grid">
            <div class="box">
              <div class="box-title">Cliente</div>
              <div><strong>${escapeHtml(cliente.nombre_completo || "—")}</strong></div>
              <div>Teléfono: ${escapeHtml(cliente.telefono || "—")}</div>
              <div>Cédula / RNC: ${escapeHtml(cliente.cedula_rnc || "—")}</div>
            </div>
            <div class="box">
              <div class="box-title">Vehículo</div>
              <div><strong>${escapeHtml(`${vehiculo.marca || ""} ${vehiculo.modelo || ""}`.trim() || "—")}</strong></div>
              <div>Tipo: ${escapeHtml(vehiculo.tipo || "—")}</div>
              <div>Placa: ${escapeHtml(vehiculo.placa || "—")}</div>
              ${vehiculo.subtipo ? `<div>Subtipo: ${escapeHtml(vehiculo.subtipo)}</div>` : ""}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto / Servicio</th>
                <th style="text-align:center">Cant.</th>
                <th style="text-align:right">P. Unit.</th>
                <th style="text-align:right">Total</th>
              </tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>

          <div class="totals">
            <div class="total-row"><span>Subtotal sin ITBIS:</span><strong>${escapeHtml(formatMoney(factura.subtotal))}</strong></div>
            <div class="total-row"><span>ITBIS incluido (18%):</span><strong>${escapeHtml(formatMoney(factura.impuesto))}</strong></div>
            <div class="total-row grand"><span>Total pagado:</span><span>${escapeHtml(formatMoney(factura.total))}</span></div>
            <div class="total-row"><span>Estado:</span><strong>${escapeHtml((factura.estado || "—").replaceAll("_", " "))}</strong></div>
            <div class="total-row"><span>Monto pagado:</span><strong>${escapeHtml(formatMoney(factura.monto_pagado ?? (factura.estado === "pagada" ? factura.total : 0)))}</strong></div>
            <div class="total-row"><span>Saldo pendiente:</span><strong>${escapeHtml(formatMoney(factura.saldo_pendiente ?? (factura.estado === "pagada" ? 0 : factura.total)))}</strong></div>
            <div class="total-row"><span>Método de pago:</span><strong>${escapeHtml(factura.estado === "pendiente" ? "Pendiente de pago" : (factura.metodo_pago || "—"))}</strong></div>
          </div>

          ${factura.notas ? `
            <div class="notes">
              <div class="box-title">Notas del Mecánico</div>
              ${escapeHtml(factura.notas)}
            </div>
          ` : ""}

          <div class="footer">
            ${escapeHtml(BUSINESS_INFO.mensajePie)}
          </div>
        </div>

        <script>
          window.onload = () => {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  ventana.document.close();
}

function FacturaComprobante({ factura }) {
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

function FacturaModal({ factura, onClose, onNuevaFactura }) {
  if (!factura) return null;

  return (
    <Modal
      title={`Factura ${factura.numero_factura || ""}`}
      subtitle="Comprobante generado correctamente."
      onClose={onClose}
      width={900}
    >
      <FacturaComprobante factura={factura} />

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 18, borderTop: `1px solid ${C.border}` }}>
        <button
          onClick={() => compartirComprobante(factura)}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 15px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.green }}
        >
          <Share2 size={14} /> COMPARTIR
        </button>
        <button
          onClick={() => imprimirComprobante(factura)}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 15px", background: C.ink, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
        >
          <Printer size={14} /> IMPRIMIR FACTURA
        </button>
        {onNuevaFactura && (
          <button
            onClick={onNuevaFactura}
            style={{ padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
          >
            NUEVA FACTURA
          </button>
        )}
      </div>
    </Modal>
  );
}


function ResponsiveStyles() {
  return (
    <style>{`
      html, body, #root {
        width: 100%;
        min-height: 100%;
        margin: 0;
      }

      * {
        box-sizing: border-box;
      }

      body {
        overflow-x: hidden;
      }

      button,
      input,
      select,
      textarea {
        font: inherit;
      }

      .gx-app {
        width: 100%;
      }

      .gx-main {
        width: 100%;
      }

      .gx-mobile-scroll {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }

      .gx-mobile-scroll > * {
        min-width: 0;
      }

      .gx-table-scroll {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }

      .gx-table-scroll::-webkit-scrollbar,
      .gx-sidebar-nav::-webkit-scrollbar {
        height: 6px;
      }

      .gx-table-scroll::-webkit-scrollbar-thumb,
      .gx-sidebar-nav::-webkit-scrollbar-thumb {
        background: #c8c8c8;
        border-radius: 999px;
      }

      @media (max-width: 1100px) {
        .gx-sidebar {
          width: 220px !important;
          min-width: 220px !important;
          padding: 16px !important;
        }

        .gx-sidebar-nav button {
          padding: 11px 12px !important;
          gap: 10px !important;
        }

        .gx-page-header {
          padding: 18px 22px !important;
        }

        .gx-screen-pad {
          padding: 22px !important;
        }

        .gx-side-column {
          max-width: 340px !important;
        }
      }

      @media (max-width: 820px) {
        .gx-app {
          flex-direction: column !important;
          min-height: 100vh !important;
        }

        .gx-sidebar {
          position: sticky !important;
          top: 0 !important;
          z-index: 500 !important;
          width: 100% !important;
          min-width: 0 !important;
          height: auto !important;
          padding: 10px 12px !important;
          gap: 10px !important;
          border-right: none !important;
          border-bottom: 1px solid #2E2E2E !important;
        }

        .gx-sidebar-brand {
          gap: 9px !important;
        }

        .gx-sidebar-brand-logo {
          width: 34px !important;
          height: 34px !important;
        }

        .gx-sidebar-nav {
          flex-direction: row !important;
          gap: 6px !important;
          overflow-x: auto !important;
          padding-bottom: 2px !important;
          scrollbar-width: thin;
        }

        .gx-sidebar-nav button {
          flex: 0 0 auto !important;
          width: auto !important;
          padding: 8px 10px !important;
          gap: 7px !important;
          border-radius: 8px !important;
          white-space: nowrap !important;
        }

        .gx-sidebar-nav button span {
          font-size: 12px !important;
        }

        .gx-sidebar-footer {
          display: none !important;
        }

        .gx-main {
          min-width: 0 !important;
          overflow-x: hidden !important;
        }

        .gx-page-header {
          padding: 15px 16px !important;
          align-items: flex-start !important;
          gap: 12px !important;
          flex-wrap: wrap !important;
        }

        .gx-page-header > div:first-child {
          min-width: 0 !important;
          flex: 1 1 260px !important;
        }

        .gx-page-header > div:first-child > div:first-child {
          font-size: 20px !important;
          line-height: 1.2 !important;
        }

        .gx-page-header > div:first-child > div:nth-child(2) {
          font-size: 12px !important;
          line-height: 1.4 !important;
        }

        .gx-screen-pad {
          padding: 16px !important;
          gap: 14px !important;
        }

        .gx-responsive-wrap {
          flex-direction: column !important;
          padding: 16px !important;
          gap: 14px !important;
        }

        .gx-side-column {
          width: 100% !important;
          max-width: none !important;
          flex: 1 1 auto !important;
        }

        .gx-wide-column {
          width: 100% !important;
          max-width: none !important;
          flex: 1 1 auto !important;
        }

        .gx-card-mobile {
          width: 100% !important;
          max-width: 100% !important;
        }

        .gx-modal-overlay {
          align-items: flex-end !important;
          padding: 0 !important;
        }

        .gx-modal-panel {
          width: 100% !important;
          max-width: 100% !important;
          max-height: 92vh !important;
          border-radius: 16px 16px 0 0 !important;
        }

        .gx-modal-header {
          position: sticky !important;
          top: 0 !important;
          z-index: 2 !important;
          background: #fff !important;
        }

        .gx-modal-body {
          padding: 16px !important;
        }

        .gx-invoice-actions {
          flex-direction: column !important;
          align-items: stretch !important;
        }

        .gx-invoice-actions > div,
        .gx-invoice-actions button {
          width: 100% !important;
        }

        .gx-payment-totals {
          flex-direction: column !important;
        }

        .gx-payment-totals > div {
          width: 100% !important;
          max-width: none !important;
        }

        .gx-form-grid {
          grid-template-columns: 1fr !important;
        }

        .gx-receipt-grid {
          grid-template-columns: 1fr !important;
        }

        .gx-receipt-table {
          min-width: 680px !important;
        }

        .gx-dashboard-metrics > div {
          flex: 1 1 100% !important;
        }

        .gx-dashboard-row {
          flex-direction: column !important;
        }

        .gx-dashboard-row > div {
          width: 100% !important;
          flex: 1 1 auto !important;
        }
      }

      @media (max-width: 520px) {
        .gx-sidebar {
          padding: 9px 10px !important;
        }

        .gx-sidebar-brand-title {
          font-size: 15px !important;
        }

        .gx-sidebar-brand-subtitle {
          font-size: 9px !important;
        }

        .gx-sidebar-nav button {
          padding: 8px !important;
        }

        .gx-sidebar-nav button span {
          font-size: 11px !important;
        }

        .gx-page-header {
          padding: 13px 12px !important;
        }

        .gx-screen-pad,
        .gx-responsive-wrap {
          padding: 12px !important;
        }

        .gx-screen-pad {
          gap: 12px !important;
        }

        .gx-card-mobile {
          padding: 14px !important;
          border-radius: 10px !important;
        }

        .gx-mobile-button-row {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          width: 100% !important;
        }

        .gx-mobile-button-row > button {
          width: 100% !important;
        }

        .gx-table-scroll {
          margin-left: -2px;
          margin-right: -2px;
        }

        input,
        select,
        textarea {
          font-size: 16px !important;
        }

        button {
          min-height: 40px;
        }
      }
    `}</style>
  );
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Gauge },
  { id: "facturacion", label: "Facturación", icon: Receipt },
  { id: "facturas", label: "Facturas", icon: History },
  { id: "caja", label: "Caja", icon: WalletCards },
  { id: "inventario", label: "Inventario", icon: CircleDot },
  { id: "clientes", label: "Clientes", icon: Users },
  { id: "reportes", label: "Reportes", icon: BarChart3 },
];

/* ---------------------------------------------------------
   SIDEBAR (compartido entre pantallas)
--------------------------------------------------------- */
function Sidebar({ active, setActive }) {
  return (
    <div
      className="gx-sidebar"
      style={{
        width: 260,
        minWidth: 260,
        background: C.sidebarBg,
        borderRight: `1px solid ${C.sidebarBorder}`,
        display: "flex",
        flexDirection: "column",
        padding: 20,
        gap: 32,
        boxSizing: "border-box",
      }}
    >
      {/* Brand */}
      <div className="gx-sidebar-brand" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          className="gx-sidebar-brand-logo"
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            background: C.red,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <X size={20} color={C.white} strokeWidth={2.5} />
        </div>
        <div>
          <div className="gx-sidebar-brand-title" style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 18, color: C.white, lineHeight: "22px" }}>
            GOMAEXPRESS
          </div>
          <div className="gx-sidebar-brand-subtitle" style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.red, textTransform: "uppercase", letterSpacing: 0.5 }}>
            Express Service
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="gx-sidebar-nav" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActive(item.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 16px",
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
              <span
                style={{
                  flex: 1,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: isActive ? 600 : 500,
                  fontSize: 15,
                  color: isActive ? C.white : C.navMuted,
                }}
              >
                {item.label}
              </span>
              {isActive && <div style={{ width: 4, height: 16, borderRadius: 2, background: C.red }} />}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="gx-sidebar-footer" style={{ marginTop: "auto", paddingTop: 20, borderTop: `1px solid ${C.sidebarBorder}`, display: "flex", alignItems: "center", gap: 12 }}>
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
        >
          <Wrench size={16} color={C.navMuted} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.white }}>Carlos Mendoza</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 400, fontSize: 11, color: C.navMuted }}>Operador de Caja • v2</div>
        </div>
      </div>
    </div>
  );
}

function PageHeader({ title, subtitle, right }) {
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

/* ---------------------------------------------------------
   PANTALLA 1: DASHBOARD
--------------------------------------------------------- */
const METRICS = [
  { label: "VENTAS DEL DÍA", value: "RD$ 114,850", trend: "+14.2%", up: true },
  { label: "VENTAS DEL MES", value: "RD$ 1,482,900", trend: "+8.7%", up: true },
  { label: "FACTURAS PENDIENTES", value: "9", trend: "2 críticas", up: false },
  { label: "FACTURAS PAGADAS", value: "38", trend: "+92%", up: true },
];

const WEEKLY_BARS = [
  { day: "Lun", h: 68 }, { day: "Mar", h: 90 }, { day: "Mie", h: 56 },
  { day: "Jue", h: 104 }, { day: "Vie", h: 136 }, { day: "Sab", h: 148 }, { day: "Dom", h: 30 },
];

const STOCK_ALERTS = [
  { name: "Goodyear Assurance 195/65R15", cat: "Carro", qty: 2 },
  { name: "Michelin Pilot Street 120/70-17", cat: "Moto", qty: 3 },
  { name: "Pirelli Scorpion ATR 265/70R16", cat: "Camioneta", qty: 1 },
  { name: "Bridgestone Battlax BT46", cat: "Moto", qty: 2 },
  { name: "Cámara Moto 3.00-18 CST", cat: "Accesorio", qty: 4 },
];

const QUICK_ACTIONS = [
  { icon: FilePlus, title: "Nueva Factura", sub: "Atender un nuevo vehículo" },
  { icon: UserPlus, title: "Nuevo Cliente", sub: "Registrar vehículo y datos" },
  { icon: Box, title: "Nuevo Producto", sub: "Entrada de mercancía al almacén" },
];

function DashboardScreen({ setActive }) {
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

function FacturacionScreen() {
  const [vehicleType, setVehicleType] = useState("carro");
  const [payMethod, setPayMethod] = useState("efectivo");
  const [estadoFactura, setEstadoFactura] = useState("pagada");
  const [montoAbonoInicial, setMontoAbonoInicial] = useState("");
  const [previewFactura, setPreviewFactura] = useState(null);

  const [clientes, setClientes] = useState([]);
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [buscadorClienteActivo, setBuscadorClienteActivo] = useState(false);
  const [clienteId, setClienteId] = useState(null);
  const [vehiculos, setVehiculos] = useState([]);
  const [vehiculoId, setVehiculoId] = useState(null);

  const [productos, setProductos] = useState([]);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [buscadorProductoActivo, setBuscadorProductoActivo] = useState(false);
  const [items, setItems] = useState([]); // {producto_id, nombre, cantidad, precio_unitario}

  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [notasFactura, setNotasFactura] = useState("");
  const [facturaGenerada, setFacturaGenerada] = useState(null);

  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);
  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [clienteForm, setClienteForm] = useState({
    nombre_completo: "",
    cedula_rnc: "",
    telefono: "",
    tipo_vehiculo: "carro",
    marca: "",
    modelo: "",
    placa: "",
  });

  function resetClienteForm() {
    setClienteForm({
      nombre_completo: "",
      cedula_rnc: "",
      telefono: "",
      tipo_vehiculo: vehicleType,
      marca: "",
      modelo: "",
      placa: "",
    });
  }

  async function guardarNuevoCliente() {
    if (!clienteForm.nombre_completo.trim()) {
      setMensaje({ tipo: "error", texto: "El nombre completo es obligatorio." });
      return;
    }
    if (!clienteForm.marca.trim() || !clienteForm.modelo.trim()) {
      setMensaje({ tipo: "error", texto: "Para registrar el vehículo debes indicar marca y modelo." });
      return;
    }

    setGuardandoCliente(true);
    setMensaje(null);

    const { data: nuevoCliente, error: errCliente } = await supabase
      .from("clientes")
      .insert({
        nombre_completo: clienteForm.nombre_completo.trim(),
        cedula_rnc: clienteForm.cedula_rnc.trim() || null,
        telefono: clienteForm.telefono.trim() || null,
      })
      .select()
      .single();

    if (errCliente) {
      setMensaje({ tipo: "error", texto: "No se pudo crear el cliente: " + errCliente.message });
      setGuardandoCliente(false);
      return;
    }

    const { data: nuevoVehiculo, error: errVehiculo } = await supabase
      .from("vehiculos")
      .insert({
        cliente_id: nuevoCliente.id,
        tipo: clienteForm.tipo_vehiculo,
        marca: clienteForm.marca.trim(),
        modelo: clienteForm.modelo.trim(),
        placa: clienteForm.placa.trim() || null,
      })
      .select()
      .single();

    if (errVehiculo) {
      // Intentamos limpiar el cliente para evitar dejar registros incompletos.
      await supabase.from("clientes").delete().eq("id", nuevoCliente.id);
      setMensaje({ tipo: "error", texto: "El cliente no pudo asociarse al vehículo: " + errVehiculo.message });
      setGuardandoCliente(false);
      return;
    }

    setClientes((prev) => [nuevoCliente, ...prev]);
    setClienteId(nuevoCliente.id);
    setVehiculos([nuevoVehiculo]);
    setVehiculoId(nuevoVehiculo.id);
    setVehicleType(clienteForm.tipo_vehiculo);
    setBusquedaCliente("");
    setMostrarNuevoCliente(false);
    resetClienteForm();
    setMensaje({ tipo: "exito", texto: `Cliente ${nuevoCliente.nombre_completo} y vehículo registrados correctamente.` });
    setGuardandoCliente(false);
  }


  useEffect(() => {
    async function cargar() {
      const { data: c } = await supabase.from("clientes").select("*").order("nombre_completo");
      setClientes(c || []);
      const { data: p } = await supabase.from("productos").select("*").order("nombre");
      setProductos(p || []);
    }
    cargar();
  }, []);

  useEffect(() => {
    async function cargarVehiculos() {
      if (!clienteId) { setVehiculos([]); setVehiculoId(null); return; }
      const { data } = await supabase.from("vehiculos").select("*").eq("cliente_id", clienteId);
      setVehiculos(data || []);
      const primerVehiculo = data && data.length > 0 ? data[0] : null;
      setVehiculoId(primerVehiculo ? primerVehiculo.id : null);
      if (primerVehiculo?.tipo) setVehicleType(primerVehiculo.tipo);
    }
    cargarVehiculos();
  }, [clienteId]);

  const clientesFiltrados = clientes.filter((c) => {
    const q = busquedaCliente.trim().toLowerCase();
    if (!q) return true;

    return (
      (c.nombre_completo || "").toLowerCase().includes(q) ||
      (c.telefono || "").toLowerCase().includes(q) ||
      (c.cedula_rnc || "").toLowerCase().includes(q)
    );
  });
  const productosFiltrados = productos.filter((p) => {
    const q = busquedaProducto.trim().toLowerCase();
    if (!q) return true;

    return (
      (p.nombre || "").toLowerCase().includes(q) ||
      (p.codigo_sku || "").toLowerCase().includes(q) ||
      (p.marca || "").toLowerCase().includes(q) ||
      (p.medida_especificacion || "").toLowerCase().includes(q)
    );
  });
  const clienteSel = clientes.find((c) => c.id === clienteId);
  const vehiculoSel = vehiculos.find((v) => v.id === vehiculoId);
  const tipoVehiculoActivo = vehiculoSel?.tipo || vehicleType;

  function productoEsCompatible(p, tipo = tipoVehiculoActivo) {
    return p?.aplica_a === "ambos" || p?.aplica_a === tipo;
  }

  function etiquetaTipoVehiculo(tipo) {
    return tipo === "moto" ? "motocicleta" : "vehículo de 4 ruedas";
  }

  function agregarProducto(p) {
    if (!vehiculoId || !vehiculoSel) {
      setMensaje({
        tipo: "error",
        texto: "Selecciona primero el vehículo del cliente antes de agregar productos.",
      });
      return;
    }

    if (!productoEsCompatible(p, vehiculoSel.tipo)) {
      setMensaje({
        tipo: "error",
        texto: `${p.nombre} no es compatible con ${etiquetaTipoVehiculo(vehiculoSel.tipo)}. Este producto está configurado para ${
          p.aplica_a === "moto" ? "motocicletas" : p.aplica_a === "carro" ? "vehículos de 4 ruedas" : "ambos"
        }. Selecciona otro producto.`,
      });
      return;
    }

    const stock = Number(p.stock_actual || 0);
    if (stock <= 0) {
      setMensaje({ tipo: "error", texto: `${p.nombre} está agotado.` });
      return;
    }

    setItems((prev) => {
      const existe = prev.find((it) => it.producto_id === p.id);
      if (existe) {
        if (existe.cantidad >= stock) {
          setMensaje({ tipo: "error", texto: `No puedes agregar más de ${stock} unidad(es) de ${p.nombre}.` });
          return prev;
        }
        return prev.map((it) => (it.producto_id === p.id ? { ...it, cantidad: it.cantidad + 1 } : it));
      }
      return [...prev, {
        producto_id: p.id,
        codigo_sku: p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`,
        nombre: p.nombre,
        cantidad: 1,
        precio_unitario: Number(p.precio_venta),
        stock_disponible: stock,
        aplica_a: p.aplica_a,
      }];
    });
    setBusquedaProducto("");
    setBuscadorProductoActivo(false);
  }

  function quitarItem(producto_id) {
    setItems((prev) => prev.filter((it) => it.producto_id !== producto_id));
  }

  // Los precios registrados ya incluyen ITBIS.
  // Ej.: si el precio de venta es RD$ 50.00, el cliente paga RD$ 50.00, no RD$ 59.00.
  const total = items.reduce((sum, it) => sum + it.cantidad * it.precio_unitario, 0);
  const subtotal = total / (1 + ITBIS_RATE);
  const itbis = total - subtotal;

  function abrirPreviewFactura() {
    if (!clienteId || !vehiculoId) {
      setMensaje({ tipo: "error", texto: "Selecciona un cliente y un vehículo antes de continuar." });
      return;
    }

    if (items.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto o servicio." });
      return;
    }

    const itemsIncompatibles = items.filter(
      (it) => it.aplica_a && it.aplica_a !== "ambos" && it.aplica_a !== vehiculoSel?.tipo
    );

    if (itemsIncompatibles.length > 0) {
      setMensaje({
        tipo: "error",
        texto: `Hay productos no compatibles con ${etiquetaTipoVehiculo(vehiculoSel?.tipo)}: ${itemsIncompatibles
          .map((it) => it.nombre)
          .join(", ")}. Retíralos antes de continuar.`,
      });
      return;
    }

    if ((estadoFactura === "pagada" || estadoFactura === "abono_parcial") && !payMethod) {
      setMensaje({ tipo: "error", texto: "Selecciona un método de pago." });
      return;
    }

    const abonoInicial = Number(montoAbonoInicial || 0);
    if (estadoFactura === "abono_parcial") {
      if (!Number.isFinite(abonoInicial) || abonoInicial <= 0) {
        setMensaje({ tipo: "error", texto: "Indica un monto de abono mayor que 0." });
        return;
      }
      if (abonoInicial >= total) {
        setMensaje({ tipo: "error", texto: "Para un abono parcial, el monto debe ser menor que el total de la factura." });
        return;
      }
    }

    setMensaje(null);

    const fechaPreview = new Date().toISOString();
    const numeroPreview = `PREVIEW-${new Date().getFullYear()}`;

    setPreviewFactura({
      numero_factura: numeroPreview,
      creado_en: fechaPreview,
      subtotal,
      impuesto: itbis,
      total,
      metodo_pago: estadoFactura === "pendiente" ? null : payMethod,
      estado: estadoFactura,
      monto_pagado:
        estadoFactura === "pagada"
          ? total
          : estadoFactura === "abono_parcial"
          ? Number(montoAbonoInicial || 0)
          : 0,
      saldo_pendiente:
        estadoFactura === "pagada"
          ? 0
          : estadoFactura === "abono_parcial"
          ? total - Number(montoAbonoInicial || 0)
          : total,
      notas: notasFactura.trim() || null,
      clientes: clienteSel ? { ...clienteSel } : null,
      vehiculos: vehiculoSel ? { ...vehiculoSel } : null,
      factura_items: items.map((it) => ({
        producto_id: it.producto_id,
        codigo_sku: it.codigo_sku,
        descripcion_servicio: it.nombre,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
        subtotal_item: it.cantidad * it.precio_unitario,
        productos: {
          nombre: it.nombre,
          codigo_sku: it.codigo_sku,
        },
      })),
      es_preview: true,
    });
  }

  async function confirmarFactura() {
    if (!clienteId || !vehiculoId) {
      setMensaje({ tipo: "error", texto: "Selecciona un cliente y un vehículo antes de generar la factura." });
      return;
    }
    if (items.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto o servicio." });
      return;
    }

    // Validar stock una segunda vez antes de guardar, por si cambió desde que se cargó.
    const ids = items.map((it) => it.producto_id);
    const { data: productosActuales, error: errStock } = await supabase
      .from("productos")
      .select("id, nombre, stock_actual, precio_venta")
      .in("id", ids);

    if (errStock) {
      setMensaje({ tipo: "error", texto: "No se pudo verificar el inventario: " + errStock.message });
      return;
    }

    for (const item of items) {
      const productoActual = productosActuales?.find((p) => p.id === item.producto_id);
      if (!productoActual) {
        setMensaje({ tipo: "error", texto: `El producto ${item.nombre} ya no existe en inventario.` });
        return;
      }
      if (Number(productoActual.stock_actual) < Number(item.cantidad)) {
        setMensaje({
          tipo: "error",
          texto: `Stock insuficiente para ${productoActual.nombre}. Disponible: ${productoActual.stock_actual}.`,
        });
        return;
      }
    }

    setGuardando(true);
    setMensaje(null);

    const numero_factura = `GE-${new Date().getFullYear()}-${Date.now().toString().slice(-8)}`;

    const { data: factura, error: errFactura } = await supabase
      .from("facturas")
      .insert({
        numero_factura,
        cliente_id: clienteId,
        vehiculo_id: vehiculoId,
        subtotal,
        impuesto: itbis,
        total,
        metodo_pago: estadoFactura === "pendiente" ? null : payMethod,
        estado: estadoFactura,
        monto_pagado:
          estadoFactura === "pagada"
            ? total
            : estadoFactura === "abono_parcial"
            ? Number(montoAbonoInicial || 0)
            : 0,
        saldo_pendiente:
          estadoFactura === "pagada"
            ? 0
            : estadoFactura === "abono_parcial"
            ? total - Number(montoAbonoInicial || 0)
            : total,
        notas: notasFactura.trim() || null,
      })
      .select()
      .single();

    if (errFactura) {
      setMensaje({ tipo: "error", texto: "Error al crear la factura: " + errFactura.message });
      setGuardando(false);
      return;
    }

    const montoInicialPagado =
      estadoFactura === "pagada"
        ? total
        : estadoFactura === "abono_parcial"
        ? Number(montoAbonoInicial || 0)
        : 0;

    if (montoInicialPagado > 0) {
      const { error: errPagoInicial } = await supabase.from("pagos_factura").insert({
        factura_id: factura.id,
        monto: montoInicialPagado,
        metodo_pago: payMethod,
        nota: estadoFactura === "pagada" ? "Pago total al generar factura" : "Abono inicial",
      });

      if (errPagoInicial) {
        await supabase.from("facturas").delete().eq("id", factura.id);
        setMensaje({ tipo: "error", texto: "No se pudo registrar el pago inicial: " + errPagoInicial.message });
        setGuardando(false);
        return;
      }
    }

    const itemsPayload = items.map((it) => ({
      factura_id: factura.id,
      producto_id: it.producto_id,
      descripcion_servicio: it.nombre,
      cantidad: it.cantidad,
      precio_unitario: it.precio_unitario,
      subtotal_item: it.cantidad * it.precio_unitario,
    }));

    const { error: errItems } = await supabase.from("factura_items").insert(itemsPayload);

    if (errItems) {
      await supabase.from("facturas").delete().eq("id", factura.id);
      setMensaje({ tipo: "error", texto: "No se pudieron guardar los ítems de la factura: " + errItems.message });
      setGuardando(false);
      return;
    }

    // Descontar inventario y registrar la salida.
    let errorInventario = null;

    for (const item of items) {
      const productoActual = productosActuales.find((p) => p.id === item.producto_id);
      const nuevoStock = Number(productoActual.stock_actual) - Number(item.cantidad);

      const { error: errUpdate } = await supabase
        .from("productos")
        .update({ stock_actual: nuevoStock })
        .eq("id", item.producto_id);

      if (errUpdate) {
        errorInventario = errUpdate;
        break;
      }

      const { error: errMovimiento } = await supabase.from("movimientos_inventario").insert({
        producto_id: item.producto_id,
        tipo_movimiento: "salida",
        cantidad: item.cantidad,
        motivo: `Factura ${numero_factura}`,
      });

      if (errMovimiento) {
        errorInventario = errMovimiento;
        break;
      }
    }

    if (errorInventario) {
      setMensaje({
        tipo: "error",
        texto: `La factura ${numero_factura} fue creada, pero hubo un problema al actualizar el inventario: ${errorInventario.message}`,
      });
      setGuardando(false);
      return;
    }

    const comprobante = {
      ...factura,
      clientes: clienteSel ? { ...clienteSel } : null,
      vehiculos: vehiculoSel ? { ...vehiculoSel } : null,
      factura_items: items.map((it) => ({
        producto_id: it.producto_id,
        codigo_sku: it.codigo_sku,
        descripcion_servicio: it.nombre,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
        subtotal_item: it.cantidad * it.precio_unitario,
        productos: {
          nombre: it.nombre,
          codigo_sku: it.codigo_sku,
        },
      })),
    };

    setPreviewFactura(null);
    setFacturaGenerada(comprobante);
    setMensaje({ tipo: "exito", texto: `Factura ${numero_factura} generada correctamente.` });
    setItems([]);
    setBusquedaProducto("");
    setNotasFactura("");
    setGuardando(false);
  }

  function iniciarNuevaFactura() {
    setFacturaGenerada(null);
    setMensaje(null);
    setClienteId(null);
    setVehiculoId(null);
    setVehiculos([]);
    setBusquedaCliente("");
    setItems([]);
    setBusquedaProducto("");
    setNotasFactura("");
    setPayMethod("efectivo");
    setEstadoFactura("pagada");
    setMontoAbonoInicial("");
    setPreviewFactura(null);
  }

  const previewModal = previewFactura ? (
    <Modal
      title="Vista previa de la factura"
      subtitle="Revisa todos los datos antes de confirmar. Todavía no se ha guardado nada."
      onClose={() => { if (!guardando) setPreviewFactura(null); }}
      width={900}
    >
      <div style={{ marginBottom: 14, padding: 12, borderRadius: 8, background: C.orangeBg, border: "1px solid #FFD6A3" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <AlertCircle size={16} color={C.orange} />
          <div>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}>
              Vista previa — aún no es una factura oficial.
            </div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub, marginTop: 3 }}>
              La fecha y hora definitivas serán las registradas por Supabase cuando confirmes.
            </div>
          </div>
        </div>
      </div>

      <FacturaComprobante factura={previewFactura} />

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 18, borderTop: `1px solid ${C.border}` }}>
        <button
          onClick={() => setPreviewFactura(null)}
          disabled={guardando}
          style={{
            padding: "10px 18px",
            background: C.bg,
            border: `1px solid ${C.border}`,
            borderRadius: 7,
            cursor: guardando ? "default" : "pointer",
            fontFamily: "Inter, sans-serif",
            fontWeight: 700,
            fontSize: 11,
            color: C.ink,
            opacity: guardando ? 0.6 : 1,
          }}
        >
          CANCELAR
        </button>

        <button
          onClick={confirmarFactura}
          disabled={guardando}
          style={{
            padding: "10px 20px",
            background: C.red,
            border: "none",
            borderRadius: 7,
            cursor: guardando ? "default" : "pointer",
            fontFamily: "Inter, sans-serif",
            fontWeight: 700,
            fontSize: 11,
            color: C.white,
            opacity: guardando ? 0.6 : 1,
          }}
        >
          {guardando ? "CONFIRMANDO..." : "CONFIRMAR Y GENERAR"}
        </button>
      </div>
    </Modal>
  ) : null;

  const nuevoClienteModal = mostrarNuevoCliente ? (
    <Modal
      title="Registrar nuevo cliente"
      subtitle="Crea el cliente y su vehículo para poder facturar inmediatamente."
      onClose={() => { if (!guardandoCliente) setMostrarNuevoCliente(false); }}
      width={700}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ padding: 12, background: C.orangeBg, borderRadius: 8, display: "flex", gap: 8, alignItems: "flex-start" }}>
          <AlertCircle size={16} color={C.orange} />
          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>
            El cliente y el vehículo se guardarán juntos y quedarán seleccionados automáticamente en la factura.
          </span>
        </div>

        <div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink, marginBottom: 10 }}>Datos del cliente</div>
          <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <FormField label="Nombre completo" required value={clienteForm.nombre_completo} onChange={(v) => setClienteForm((f) => ({ ...f, nombre_completo: v }))} placeholder="Ej. Juan Pérez" />
            <FormField label="Cédula / RNC" value={clienteForm.cedula_rnc} onChange={(v) => setClienteForm((f) => ({ ...f, cedula_rnc: v }))} placeholder="001-0000000-0" />
            <FormField label="Teléfono" value={clienteForm.telefono} onChange={(v) => setClienteForm((f) => ({ ...f, telefono: v }))} placeholder="809-000-0000" />
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 18 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink, marginBottom: 10 }}>Datos del vehículo</div>
          <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <div>
              <label style={labelStyle()}>Tipo de vehículo *</label>
              <select value={clienteForm.tipo_vehiculo} onChange={(e) => setClienteForm((f) => ({ ...f, tipo_vehiculo: e.target.value }))} style={inputStyle()}>
                <option value="carro">Carro</option>
                <option value="moto">Motocicleta</option>
              </select>
            </div>
            <FormField label="Marca" required value={clienteForm.marca} onChange={(v) => setClienteForm((f) => ({ ...f, marca: v }))} placeholder="Toyota, Honda..." />
            <FormField label="Modelo" required value={clienteForm.modelo} onChange={(v) => setClienteForm((f) => ({ ...f, modelo: v }))} placeholder="Corolla, Civic..." />
            <FormField label="Placa" value={clienteForm.placa} onChange={(v) => setClienteForm((f) => ({ ...f, placa: v }))} placeholder="A000000" />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 6 }}>
          <button onClick={() => setMostrarNuevoCliente(false)} disabled={guardandoCliente} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
            CANCELAR
          </button>
          <button onClick={guardarNuevoCliente} disabled={guardandoCliente} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: guardandoCliente ? "default" : "pointer", opacity: guardandoCliente ? 0.6 : 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>
            <Save size={14} /> {guardandoCliente ? "GUARDANDO..." : "GUARDAR CLIENTE"}
          </button>
        </div>
      </div>
    </Modal>
  ) : null;

  return (
    <>
      {nuevoClienteModal}
      {previewModal}
      <FacturaModal
        factura={facturaGenerada}
        onClose={() => setFacturaGenerada(null)}
        onNuevaFactura={iniciarNuevaFactura}
      />
      <PageHeader
        title="Nueva Facturación de Taller"
        subtitle="Procesamiento de orden de servicio y neumáticos"
      />
      <div className="gx-responsive-wrap" style={{ padding: 32, display: "flex", gap: 24, flexWrap: "wrap" }}>
        {/* Left column */}
        <div className="gx-side-column" style={{ display: "flex", flexDirection: "column", gap: 20, flex: "1 1 340px", maxWidth: 380 }}>
          {/* Selector tipo de vehículo */}
          <div className="gx-card-mobile" style={{ ...cardStyle, padding: 20 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink, marginBottom: 12 }}>Tipo de Vehículo</div>
            <div className="gx-mobile-button-row" style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setVehicleType("moto")}
                style={{
                  flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "14px 8px",
                  borderRadius: 10, cursor: "pointer",
                  background: vehicleType === "moto" ? C.red : C.bg,
                  border: vehicleType === "moto" ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                }}
              >
                <Bike size={22} color={vehicleType === "moto" ? C.white : C.sub} />
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: vehicleType === "moto" ? C.white : C.ink }}>Motocicleta</span>
              </button>
              <button
                onClick={() => setVehicleType("carro")}
                style={{
                  flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "14px 8px",
                  borderRadius: 10, cursor: "pointer",
                  background: vehicleType === "carro" ? C.red : C.bg,
                  border: vehicleType === "carro" ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                }}
              >
                <Car size={22} color={vehicleType === "carro" ? C.white : C.sub} />
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: vehicleType === "carro" ? C.white : C.ink }}>Vehículo (4 ruedas)</span>
              </button>
            </div>
          </div>

          {/* Cliente y vehículo */}
          <div style={{ ...cardStyle, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink }}>Cliente y Vehículo</div>
              <button
                onClick={() => { resetClienteForm(); setMostrarNuevoCliente(true); }}
                style={{ display: "flex", alignItems: "center", gap: 5, border: "none", background: C.red, color: C.white, borderRadius: 6, padding: "7px 10px", cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10 }}
              >
                <UserRoundPlus size={13} /> NUEVO
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 12, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
              <Search size={16} color="#9E9E9E" />
              <input
                type="text"
                value={busquedaCliente}
                onFocus={() => setBuscadorClienteActivo(true)}
                onBlur={() => setTimeout(() => setBuscadorClienteActivo(false), 180)}
                onChange={(e) => {
                  setBusquedaCliente(e.target.value);
                  setBuscadorClienteActivo(true);
                }}
                placeholder="Buscar por nombre, teléfono o cédula/RNC..."
                style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink }}
              />
            </div>
            {buscadorClienteActivo && (
              <div style={{ maxHeight: 180, overflowY: "auto", border: `1px solid ${C.border}`, borderRadius: 8, background: C.white, boxShadow: "0 6px 18px rgba(0,0,0,0.08)" }}>
                {clientesFiltrados.length === 0 && (
                  <div style={{ padding: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>No se encontró el cliente.</span>
                      <button
                        onClick={() => { resetClienteForm(); setMostrarNuevoCliente(true); }}
                        style={{ border: "none", background: C.red, color: C.white, borderRadius: 6, padding: "7px 10px", cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}
                      >
                        + Nuevo cliente
                      </button>
                    </div>
                )}
                {clientesFiltrados.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setClienteId(c.id);
                      setBusquedaCliente("");
                      setBuscadorClienteActivo(false);
                    }}
                    style={{ padding: 10, cursor: "pointer", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink, borderBottom: `1px solid ${C.border}` }}
                  >
                    <div style={{ fontWeight: 700 }}>{c.nombre_completo}</div>
                    <div style={{ marginTop: 3, fontSize: 10, color: C.sub }}>
                      {c.telefono || "Sin teléfono"}
                      {c.cedula_rnc ? ` • ${c.cedula_rnc}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {clienteSel ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Cliente:</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.ink }}>{clienteSel.nombre_completo}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>RNC/Cédula:</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.ink }}>{clienteSel.cedula_rnc || "—"}</span>
                </div>
                <div>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Vehículo:</span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    {vehiculos.length === 0 && <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Este cliente no tiene vehículos registrados.</span>}
                    {vehiculos.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => {
                          setVehiculoId(v.id);
                          setVehicleType(v.tipo);
                          const incompatibles = items.filter(
                            (it) => it.aplica_a && it.aplica_a !== "ambos" && it.aplica_a !== v.tipo
                          );
                          if (incompatibles.length > 0) {
                            setMensaje({
                              tipo: "error",
                              texto: `Cambiaste a ${etiquetaTipoVehiculo(v.tipo)}. Revisa la factura: ${incompatibles
                                .map((it) => it.nombre)
                                .join(", ")} no es compatible con este vehículo.`,
                            });
                          }
                        }}
                        style={{
                          padding: "6px 10px", borderRadius: 6, cursor: "pointer",
                          background: vehiculoId === v.id ? C.red : C.bg,
                          border: vehiculoId === v.id ? "none" : `1px solid ${C.border}`,
                          fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 11,
                          color: vehiculoId === v.id ? C.white : C.ink,
                        }}
                      >
                        {v.marca} {v.modelo} {v.placa ? `(${v.placa})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                Busca y selecciona un cliente arriba.
              </div>
            )}
          </div>

          {/* Notas del mecánico / observaciones de la factura */}
          <div style={{ ...cardStyle, padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink }}>
              Notas del Mecánico
            </div>
            <textarea
              value={notasFactura}
              onChange={(e) => setNotasFactura(e.target.value)}
              placeholder="Ej: Revisión de balanceo trasera necesaria después de instalar los neumáticos delanteros nuevos..."
              rows={5}
              maxLength={1000}
              style={{
                width: "100%",
                boxSizing: "border-box",
                resize: "vertical",
                padding: 12,
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: 8,
                outline: "none",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                lineHeight: 1.5,
                color: C.ink,
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                Estas observaciones se guardarán junto con la factura.
              </span>
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                {notasFactura.length}/1000
              </span>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="gx-wide-column gx-card-mobile" style={{ ...cardStyle, flex: "2 1 500px", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 8,
              background: vehiculoSel ? C.greenBg : C.orangeBg,
              border: `1px solid ${vehiculoSel ? "#C8E6C9" : "#FFE0B2"}`,
            }}
          >
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: vehiculoSel ? C.green : C.orange, fontWeight: 700 }}>
              {vehiculoSel
                ? `Filtrando compatibilidad para ${vehiculoSel.tipo === "moto" ? "Motocicleta" : "Vehículo de 4 ruedas"}: ${vehiculoSel.marca || ""} ${vehiculoSel.modelo || ""}`
                : "Selecciona primero un cliente y un vehículo para validar los productos."}
            </span>
          </div>

          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, padding: 12, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
                <Search size={18} color={C.sub} />
                <input
                  type="text"
                  value={busquedaProducto}
                  onFocus={() => setBuscadorProductoActivo(true)}
                  onBlur={() => setTimeout(() => setBuscadorProductoActivo(false), 180)}
                  onChange={(e) => {
                    setBusquedaProducto(e.target.value);
                    setBuscadorProductoActivo(true);
                  }}
                  placeholder="Escriba código, SKU, nombre, marca o medida..."
                  style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setBusquedaProducto((q) => q.trim());
                  setBuscadorProductoActivo(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "11px 16px",
                  background: C.red,
                  border: "none",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 11,
                  color: C.white,
                }}
              >
                <Search size={14} />
                BUSCAR
              </button>
            </div>
            {buscadorProductoActivo && (
              <div style={{ position: "absolute", zIndex: 10, top: "100%", left: 0, right: 0, marginTop: 4, background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, maxHeight: 300, overflowY: "auto", boxShadow: "0px 8px 22px rgba(0,0,0,0.12)" }}>
                {productosFiltrados.length === 0 && (
                  <div style={{ padding: 10, fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Sin resultados en inventario.</div>
                )}
                {productosFiltrados.map((p) => {
                  const compatible = vehiculoSel ? productoEsCompatible(p, vehiculoSel.tipo) : false;

                  return (
                    <div
                      key={p.id}
                      onClick={() => agregarProducto(p)}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: 10,
                        cursor: "pointer",
                        borderBottom: `1px solid ${C.border}`,
                        background: vehiculoSel && !compatible ? C.redBg : C.white,
                        opacity: vehiculoSel && !compatible ? 0.72 : 1,
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                        <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
                          {p.nombre}
                        </span>
                        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                          Código: {p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`}
                          {" • "}Stock: {p.stock_actual ?? 0}
                          {p.medida_especificacion ? ` • ${p.medida_especificacion}` : ""}
                          {" • "}Aplica: {p.aplica_a === "moto" ? "Moto" : p.aplica_a === "carro" ? "Carro" : "Ambos"}
                        </span>

                        {!vehiculoSel && (
                          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.orange }}>
                            Selecciona un vehículo para validar compatibilidad.
                          </span>
                        )}

                        {vehiculoSel && !compatible && (
                          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.red }}>
                            NO COMPATIBLE con el vehículo seleccionado.
                          </span>
                        )}

                        {vehiculoSel && compatible && (
                          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.green }}>
                            Compatible
                          </span>
                        )}
                      </div>

                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.red, whiteSpace: "nowrap" }}>
                        {formatMoney(p.precio_venta)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tabla */}
          <div className="gx-table-scroll">
            <div style={{ display: "flex", padding: 12, background: C.ink, borderRadius: 6, gap: 8 }}>
              <span style={{ flex: "0 0 100px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>CÓDIGO</span>
              <span style={{ flex: 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>PRODUCTO / SERVICIO</span>
              <span style={{ flex: "0 0 50px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>CANT</span>
              <span style={{ flex: "0 0 90px", textAlign: "right", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>P. UNIT.</span>
              <span style={{ flex: "0 0 90px", textAlign: "right", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>TOTAL</span>
              <span style={{ flex: "0 0 24px" }} />
            </div>
            {items.length === 0 && (
              <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>Busca arriba y agrega productos o servicios a la factura.</div>
            )}
            {items.map((it) => (
              <div key={it.producto_id} style={{ display: "flex", alignItems: "center", padding: 12, borderBottom: `1px solid ${C.border}`, gap: 8 }}>
                <span style={{ flex: "0 0 100px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub }}>
                  {it.codigo_sku || `PRD-${String(it.producto_id).padStart(4, "0")}`}
                </span>
                <span style={{ flex: 1, fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{it.nombre}</span>
                <input
                  type="number"
                  min="1"
                  value={it.cantidad}
                  onChange={(e) => {
                    const v = Math.max(1, parseInt(e.target.value || "1", 10));
                    setItems((prev) => prev.map((x) => (x.producto_id === it.producto_id ? { ...x, cantidad: v } : x)));
                  }}
                  style={{
                    flex: "0 0 64px",
                    width: 64,
                    height: 34,
                    boxSizing: "border-box",
                    textAlign: "center",
                    background: C.white,
                    color: C.ink,
                    WebkitTextFillColor: C.ink,
                    colorScheme: "light",
                    border: `1px solid ${C.border}`,
                    borderRadius: 6,
                    outline: "none",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 13,
                  }}
                />
                <span style={{ flex: "0 0 90px", textAlign: "right", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink }}>RD$ {it.precio_unitario.toLocaleString()}</span>
                <span style={{ flex: "0 0 90px", textAlign: "right", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.ink }}>RD$ {(it.cantidad * it.precio_unitario).toLocaleString()}</span>
                <button onClick={() => quitarItem(it.producto_id)} style={{ flex: "0 0 24px", background: "none", border: "none", cursor: "pointer" }}>
                  <X size={14} color={C.sub} />
                </button>
              </div>
            ))}
          </div>

          {/* Pago y totales */}
          <div className="gx-payment-totals" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 20, paddingTop: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.ink, marginBottom: 8 }}>Estado de la Factura</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => setEstadoFactura("pagada")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 6,
                      cursor: "pointer",
                      background: estadoFactura === "pagada" ? C.green : C.bg,
                      border: estadoFactura === "pagada" ? "none" : `1px solid ${C.border}`,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                      color: estadoFactura === "pagada" ? C.white : C.ink,
                    }}
                  >
                    PAGADA
                  </button>
                  <button
                    onClick={() => {
                      setEstadoFactura("pendiente");
                      setMontoAbonoInicial("");
                    }}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 6,
                      cursor: "pointer",
                      background: estadoFactura === "pendiente" ? C.orange : C.bg,
                      border: estadoFactura === "pendiente" ? "none" : `1px solid ${C.border}`,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                      color: estadoFactura === "pendiente" ? C.white : C.ink,
                    }}
                  >
                    PENDIENTE
                  </button>

                  <button
                    onClick={() => setEstadoFactura("abono_parcial")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 6,
                      cursor: "pointer",
                      background: estadoFactura === "abono_parcial" ? C.orange : C.bg,
                      border: estadoFactura === "abono_parcial" ? "none" : `1px solid ${C.border}`,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                      color: estadoFactura === "abono_parcial" ? C.white : C.ink,
                    }}
                  >
                    ABONO PARCIAL
                  </button>
                </div>

                <div style={{ marginTop: 6, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                  {estadoFactura === "pagada"
                    ? "El pago fue recibido completo."
                    : estadoFactura === "abono_parcial"
                    ? "Se registrará un primer abono y quedará un saldo pendiente."
                    : "La factura quedará pendiente de cobro sin pago inicial."}
                </div>

                {estadoFactura === "abono_parcial" && (
                  <div style={{ marginTop: 10 }}>
                    <label style={labelStyle()}>Monto del abono inicial *</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={montoAbonoInicial}
                      onChange={(e) => setMontoAbonoInicial(e.target.value)}
                      placeholder={`Menor que ${formatMoney(total)}`}
                      style={inputStyle()}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 5 }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>Total:</span>
                      <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(total)}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 3 }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>Saldo luego del abono:</span>
                      <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.orange }}>
                        {formatMoney(Math.max(0, total - Number(montoAbonoInicial || 0)))}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ opacity: estadoFactura === "pendiente" ? 0.45 : 1 }}>
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.ink, marginBottom: 8 }}>Método de Pago</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {["efectivo", "tarjeta", "transferencia"].map((m) => (
                    <button
                      key={m}
                      disabled={estadoFactura === "pendiente"}
                      onClick={() => setPayMethod(m)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 6,
                        cursor: estadoFactura !== "pendiente" ? "pointer" : "not-allowed",
                        background: estadoFactura !== "pendiente" && payMethod === m ? C.red : C.bg,
                        border: estadoFactura !== "pendiente" && payMethod === m ? "none" : `1px solid ${C.border}`,
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        fontSize: 11,
                        color: estadoFactura !== "pendiente" && payMethod === m ? C.white : C.ink,
                        textTransform: "capitalize",
                      }}
                    >
                      {m === "transferencia" ? "Transf." : m}
                    </button>
                  ))}
                </div>
                {estadoFactura === "pendiente" && (
                  <div style={{ marginTop: 6, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.orange }}>
                    El método de pago se dejará vacío hasta que el cliente pague o abone.
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 220 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>Subtotal sin ITBIS:</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{formatMoney(subtotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>ITBIS incluido (18%):</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{formatMoney(itbis)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink }}>Total Neto:</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 18, color: C.red }}>{formatMoney(total)}</span>
              </div>
            </div>
          </div>

          {/* Mensaje */}
          {mensaje && (
            <div style={{ padding: 12, borderRadius: 8, background: mensaje.tipo === "exito" ? C.greenBg : C.redBg }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: mensaje.tipo === "exito" ? C.green : C.red }}>{mensaje.texto}</span>
            </div>
          )}

          {/* Acciones */}
          <div className="gx-invoice-actions" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 20, borderTop: `1px solid ${C.border}`, flexWrap: "wrap", gap: 12 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
              Al generar la factura podrás imprimirla o compartirla.
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={abrirPreviewFactura}
                disabled={guardando}
                style={{ padding: "10px 24px", background: C.red, border: "none", borderRadius: 8, cursor: guardando ? "default" : "pointer", opacity: guardando ? 0.6 : 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.white }}
              >
                {guardando ? "PROCESANDO..." : "REVISAR Y GENERAR"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}


/* ---------------------------------------------------------
   PANTALLA: FACTURAS GENERADAS
--------------------------------------------------------- */
function FacturasScreen() {
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [buscadorFacturasActivo, setBuscadorFacturasActivo] = useState(false);
  const [estadoFiltro, setEstadoFiltro] = useState("todas");
  const [facturaActiva, setFacturaActiva] = useState(null);
  const [facturaPorCobrar, setFacturaPorCobrar] = useState(null);
  const [metodoCobro, setMetodoCobro] = useState("efectivo");
  const [tipoCobro, setTipoCobro] = useState("total");
  const [montoAbono, setMontoAbono] = useState("");
  const [procesandoCobro, setProcesandoCobro] = useState(false);
  const [mensajeFacturas, setMensajeFacturas] = useState(null);
  const [facturaPorAnular, setFacturaPorAnular] = useState(null);
  const [procesandoAnulacion, setProcesandoAnulacion] = useState(false);

  async function cargarFacturas() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("facturas")
      .select(`
        id,
        numero_factura,
        subtotal,
        impuesto,
        descuento,
        total,
        metodo_pago,
        estado,
        monto_pagado,
        saldo_pendiente,
        notas,
        creado_en,
        cliente_id,
        vehiculo_id,
        clientes (
          id,
          nombre_completo,
          telefono,
          cedula_rnc
        ),
        vehiculos (
          id,
          tipo,
          placa,
          marca,
          modelo,
          subtipo
        ),
        factura_items (
          id,
          producto_id,
          descripcion_servicio,
          cantidad,
          precio_unitario,
          subtotal_item,
          productos (
            id,
            nombre,
            codigo_sku
          )
        ),
        pagos_factura (
          id,
          monto,
          metodo_pago,
          nota,
          creado_en
        )
      `)
      .order("creado_en", { ascending: false })
      .limit(250);

    if (error) {
      setError(error.message);
      setFacturas([]);
    } else {
      setFacturas(data || []);
    }

    setLoading(false);
  }

  async function confirmarCobroPendiente() {
    if (!facturaPorCobrar) return;

    const totalFactura = Number(facturaPorCobrar.total || 0);
    const pagadoActual = Number(
      facturaPorCobrar.monto_pagado ??
      (facturaPorCobrar.estado === "pagada" ? totalFactura : 0)
    );
    const saldoActual = Math.max(
      0,
      Number(
        facturaPorCobrar.saldo_pendiente ??
        (totalFactura - pagadoActual)
      )
    );

    const monto =
      tipoCobro === "total"
        ? saldoActual
        : Number(montoAbono || 0);

    if (!Number.isFinite(monto) || monto <= 0) {
      setMensajeFacturas({ tipo: "error", texto: "Indica un monto de abono válido." });
      return;
    }

    if (monto > saldoActual) {
      setMensajeFacturas({
        tipo: "error",
        texto: `El abono no puede superar el saldo pendiente de ${formatMoney(saldoActual)}.`,
      });
      return;
    }

    setProcesandoCobro(true);
    setMensajeFacturas(null);

    const nuevoPagado = pagadoActual + monto;
    const nuevoSaldo = Math.max(0, totalFactura - nuevoPagado);
    const nuevoEstado = nuevoSaldo <= 0.005 ? "pagada" : "abono_parcial";

    const { error: errorPago } = await supabase.from("pagos_factura").insert({
      factura_id: facturaPorCobrar.id,
      monto,
      metodo_pago: metodoCobro,
      nota: nuevoEstado === "pagada" ? "Pago final" : "Abono parcial",
    });

    if (errorPago) {
      setMensajeFacturas({
        tipo: "error",
        texto: "No se pudo registrar el abono: " + errorPago.message,
      });
      setProcesandoCobro(false);
      return;
    }

    const { data, error } = await supabase
      .from("facturas")
      .update({
        estado: nuevoEstado,
        metodo_pago: metodoCobro,
        monto_pagado: nuevoPagado,
        saldo_pendiente: nuevoSaldo,
      })
      .eq("id", facturaPorCobrar.id)
      .select()
      .single();

    if (error) {
      setMensajeFacturas({
        tipo: "error",
        texto: "El abono se registró, pero no se pudo actualizar la factura: " + error.message,
      });
      setProcesandoCobro(false);
      return;
    }

    const pagoNuevo = {
      monto,
      metodo_pago: metodoCobro,
      nota: nuevoEstado === "pagada" ? "Pago final" : "Abono parcial",
      creado_en: new Date().toISOString(),
    };

    setFacturas((prev) =>
      prev.map((f) =>
        f.id === facturaPorCobrar.id
          ? {
              ...f,
              ...data,
              estado: nuevoEstado,
              metodo_pago: metodoCobro,
              monto_pagado: nuevoPagado,
              saldo_pendiente: nuevoSaldo,
              pagos_factura: [...(f.pagos_factura || []), pagoNuevo],
            }
          : f
      )
    );

    if (facturaActiva?.id === facturaPorCobrar.id) {
      setFacturaActiva((prev) =>
        prev
          ? {
              ...prev,
              ...data,
              estado: nuevoEstado,
              metodo_pago: metodoCobro,
              monto_pagado: nuevoPagado,
              saldo_pendiente: nuevoSaldo,
              pagos_factura: [...(prev.pagos_factura || []), pagoNuevo],
            }
          : prev
      );
    }

    setFacturaPorCobrar(null);
    setMetodoCobro("efectivo");
    setTipoCobro("total");
    setMontoAbono("");

    setMensajeFacturas({
      tipo: "exito",
      texto:
        nuevoEstado === "pagada"
          ? `La factura ${facturaPorCobrar.numero_factura} quedó pagada completamente.`
          : `Abono de ${formatMoney(monto)} registrado. Saldo pendiente: ${formatMoney(nuevoSaldo)}.`,
    });

    setProcesandoCobro(false);
  }

  async function confirmarAnulacionFactura() {
    if (!facturaPorAnular) return;

    setProcesandoAnulacion(true);
    setMensajeFacturas(null);

    const facturaId = facturaPorAnular.id;
    const numeroFactura = facturaPorAnular.numero_factura;

    const { data, error } = await supabase.rpc("anular_factura", {
      p_factura_id: facturaId,
    });

    if (error) {
      setMensajeFacturas({
        tipo: "error",
        texto: "No se pudo anular la factura: " + error.message,
      });
      setProcesandoAnulacion(false);
      return;
    }

    // La RPC devuelve el resultado de la operación.
    if (data && data.ok === false) {
      setMensajeFacturas({
        tipo: "error",
        texto: data.mensaje || "No se pudo anular la factura.",
      });
      setProcesandoAnulacion(false);
      return;
    }

    // Actualizamos la interfaz local. El inventario se restaura dentro de PostgreSQL.
    setFacturas((prev) =>
      prev.map((f) =>
        f.id === facturaId
          ? {
              ...f,
              estado: "anulada",
              saldo_pendiente: 0,
            }
          : f
      )
    );

    if (facturaActiva?.id === facturaId) {
      setFacturaActiva((prev) =>
        prev
          ? {
              ...prev,
              estado: "anulada",
              saldo_pendiente: 0,
            }
          : prev
      );
    }

    setMensajeFacturas({
      tipo: "exito",
      texto: `Factura ${numeroFactura} anulada correctamente. El inventario fue restaurado.`,
    });

    setFacturaPorAnular(null);
    setProcesandoAnulacion(false);
  }

  useEffect(() => {
    cargarFacturas();
  }, []);

  const clientesConFacturas = Array.from(
    new Map(
      facturas
        .map((f) => facturaCliente(f))
        .filter((c) => c?.id)
        .map((c) => [c.id, c])
    ).values()
  ).sort((a, b) => (a.nombre_completo || "").localeCompare(b.nombre_completo || ""));

  const clientesFacturasFiltrados = clientesConFacturas.filter((c) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;

    return (
      (c.nombre_completo || "").toLowerCase().includes(q) ||
      (c.telefono || "").toLowerCase().includes(q) ||
      (c.cedula_rnc || "").toLowerCase().includes(q)
    );
  });

  const facturasFiltradas = facturas.filter((f) => {
    const cliente = facturaCliente(f);
    const vehiculo = facturaVehiculo(f);
    const q = busqueda.trim().toLowerCase();

    const coincideEstado = estadoFiltro === "todas" || f.estado === estadoFiltro;
    const coincideTexto =
      !q ||
      (cliente.nombre_completo || "").toLowerCase().includes(q) ||
      (cliente.cedula_rnc || "").toLowerCase().includes(q) ||
      (cliente.telefono || "").toLowerCase().includes(q);

    return coincideEstado && coincideTexto;
  });

  return (
    <>
      <FacturaModal factura={facturaActiva} onClose={() => setFacturaActiva(null)} />

      {facturaPorAnular && (
        <Modal
          title="Anular factura"
          subtitle={`Factura ${facturaPorAnular.numero_factura}`}
          onClose={() => {
            if (!procesandoAnulacion) setFacturaPorAnular(null);
          }}
          width={520}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ padding: 14, background: C.redBg, borderRadius: 8, border: "1px solid #FFCDD2" }}>
              <div style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                <AlertCircle size={17} color={C.red} />
                <div>
                  <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.red }}>
                    ¿Seguro que deseas anular esta factura?
                  </div>
                  <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 5, lineHeight: 1.5 }}>
                    La factura permanecerá en el historial con estado ANULADA. No se eliminará.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Total:</span>
              <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>{formatMoney(facturaPorAnular.total)}</strong>
            </div>

            <div style={{ padding: 11, background: C.orangeBg, borderRadius: 7, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.orange }}>
              Al confirmar, la factura se marcará como ANULADA, el saldo pendiente quedará en 0 y los productos de la factura volverán automáticamente al inventario.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setFacturaPorAnular(null)}
                disabled={procesandoAnulacion}
                style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}
              >
                CANCELAR
              </button>
              <button
                onClick={confirmarAnulacionFactura}
                disabled={procesandoAnulacion}
                style={{ padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: procesandoAnulacion ? "default" : "pointer", opacity: procesandoAnulacion ? 0.65 : 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
              >
                {procesandoAnulacion ? "ANULANDO..." : "CONFIRMAR ANULACIÓN"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {facturaPorCobrar && (
        <Modal
          title="Registrar pago pendiente"
          subtitle={`Factura ${facturaPorCobrar.numero_factura} • Saldo: ${formatMoney(facturaPorCobrar.saldo_pendiente ?? facturaPorCobrar.total)}`}
          onClose={() => {
            if (!procesandoCobro) {
              setFacturaPorCobrar(null);
              setMetodoCobro("efectivo");
              setTipoCobro("total");
              setMontoAbono("");
            }
          }}
          width={520}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ padding: 13, background: C.orangeBg, borderRadius: 8, border: "1px solid #FFD6A3" }}>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
                Esta factura tiene saldo pendiente.
              </div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 4 }}>
                Puedes cobrar el saldo completo o registrar un abono parcial.
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Total factura:</span>
                <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink }}>{formatMoney(facturaPorCobrar.total)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Pagado:</span>
                <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.green }}>{formatMoney(facturaPorCobrar.monto_pagado || 0)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Saldo pendiente:</span>
                <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.orange }}>{formatMoney(facturaPorCobrar.saldo_pendiente ?? facturaPorCobrar.total)}</strong>
              </div>
            </div>

            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink, marginBottom: 9 }}>
                Tipo de cobro
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => {
                    setTipoCobro("total");
                    setMontoAbono("");
                  }}
                  style={{
                    flex: 1,
                    padding: "9px 12px",
                    borderRadius: 7,
                    cursor: "pointer",
                    border: tipoCobro === "total" ? `1px solid ${C.green}` : `1px solid ${C.border}`,
                    background: tipoCobro === "total" ? C.greenBg : C.bg,
                    color: tipoCobro === "total" ? C.green : C.ink,
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 10,
                  }}
                >
                  PAGAR SALDO COMPLETO
                </button>
                <button
                  onClick={() => setTipoCobro("abono")}
                  style={{
                    flex: 1,
                    padding: "9px 12px",
                    borderRadius: 7,
                    cursor: "pointer",
                    border: tipoCobro === "abono" ? `1px solid ${C.orange}` : `1px solid ${C.border}`,
                    background: tipoCobro === "abono" ? C.orangeBg : C.bg,
                    color: tipoCobro === "abono" ? C.orange : C.ink,
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 10,
                  }}
                >
                  ABONO PARCIAL
                </button>
              </div>

              {tipoCobro === "abono" && (
                <div style={{ marginTop: 10 }}>
                  <label style={labelStyle()}>Monto a abonar *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={montoAbono}
                    onChange={(e) => setMontoAbono(e.target.value)}
                    placeholder={`Máximo ${formatMoney(facturaPorCobrar.saldo_pendiente ?? facturaPorCobrar.total)}`}
                    style={inputStyle()}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 5 }}>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>Nuevo saldo estimado:</span>
                    <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.orange }}>
                      {formatMoney(Math.max(
                        0,
                        Number(facturaPorCobrar.saldo_pendiente ?? facturaPorCobrar.total) - Number(montoAbono || 0)
                      ))}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink, marginBottom: 9 }}>
                Método de pago recibido
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["efectivo", "tarjeta", "transferencia"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMetodoCobro(m)}
                    style={{
                      padding: "9px 13px",
                      borderRadius: 7,
                      cursor: "pointer",
                      border: metodoCobro === m ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                      background: metodoCobro === m ? C.red : C.bg,
                      color: metodoCobro === m ? C.white : C.ink,
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                      textTransform: "capitalize",
                    }}
                  >
                    {m === "transferencia" ? "Transferencia" : m}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => {
                  setFacturaPorCobrar(null);
                  setMetodoCobro("efectivo");
                  setTipoCobro("total");
                  setMontoAbono("");
                }}
                disabled={procesandoCobro}
                style={{
                  padding: "10px 16px",
                  background: C.bg,
                  border: `1px solid ${C.border}`,
                  borderRadius: 7,
                  cursor: procesandoCobro ? "default" : "pointer",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 11,
                  color: C.ink,
                }}
              >
                CANCELAR
              </button>

              <button
                onClick={confirmarCobroPendiente}
                disabled={procesandoCobro}
                style={{
                  padding: "10px 18px",
                  background: C.green,
                  border: "none",
                  borderRadius: 7,
                  cursor: procesandoCobro ? "default" : "pointer",
                  opacity: procesandoCobro ? 0.65 : 1,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 11,
                  color: C.white,
                }}
              >
                {procesandoCobro
                  ? "REGISTRANDO..."
                  : tipoCobro === "total"
                  ? "CONFIRMAR PAGO"
                  : "REGISTRAR ABONO"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <PageHeader
        title="Facturas Generadas"
        subtitle="Consulta, visualiza, imprime o comparte las facturas registradas."
        right={
          <button
            onClick={cargarFacturas}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 13px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}
          >
            <RefreshCw size={14} /> ACTUALIZAR
          </button>
        }
      />

      <div style={{ padding: 32, display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ ...cardStyle, padding: 18, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 320px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 11, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8 }}>
              <Search size={16} color={C.sub} />
              <input
                value={busqueda}
                onFocus={() => setBuscadorFacturasActivo(true)}
                onBlur={() => setTimeout(() => setBuscadorFacturasActivo(false), 180)}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setBuscadorFacturasActivo(true);
                }}
                placeholder="Buscar facturas por cliente, teléfono o cédula/RNC..."
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}
              />
              {busqueda && (
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setBusqueda("");
                    setBuscadorFacturasActivo(true);
                  }}
                  title="Limpiar búsqueda"
                  style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2 }}
                >
                  <X size={14} color={C.sub} />
                </button>
              )}
            </div>

            {buscadorFacturasActivo && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 30,
                  top: "calc(100% + 5px)",
                  left: 0,
                  right: 0,
                  maxHeight: 250,
                  overflowY: "auto",
                  background: C.white,
                  border: `1px solid ${C.border}`,
                  borderRadius: 8,
                  boxShadow: "0 8px 22px rgba(0,0,0,0.12)",
                }}
              >
                {clientesFacturasFiltrados.length === 0 ? (
                  <div style={{ padding: 12, fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                    No hay clientes con facturas que coincidan.
                  </div>
                ) : (
                  clientesFacturasFiltrados.map((c) => (
                    <div
                      key={c.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBusqueda(c.nombre_completo || "");
                        setBuscadorFacturasActivo(false);
                      }}
                      style={{
                        padding: "10px 12px",
                        borderBottom: `1px solid ${C.border}`,
                        cursor: "pointer",
                        background: C.white,
                      }}
                    >
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
                        {c.nombre_completo}
                      </div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub, marginTop: 3 }}>
                        {c.telefono || "Sin teléfono"}
                        {c.cedula_rnc ? ` • ${c.cedula_rnc}` : ""}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              ["todas", "Todas"],
              ["pagada", "Pagadas"],
              ["pendiente", "Pendientes"],
              ["abono_parcial", "Abono parcial"],
              ["anulada", "Anuladas"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setEstadoFiltro(value)}
                style={{
                  padding: "8px 11px",
                  borderRadius: 18,
                  cursor: "pointer",
                  border: estadoFiltro === value ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                  background: estadoFiltro === value ? C.red : C.white,
                  color: estadoFiltro === value ? C.white : C.ink,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 10,
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {mensajeFacturas && (
          <div
            style={{
              padding: 13,
              borderRadius: 8,
              background: mensajeFacturas.tipo === "exito" ? C.greenBg : C.redBg,
              border: `1px solid ${mensajeFacturas.tipo === "exito" ? "#C8E6C9" : "#FFCDD2"}`,
            }}
          >
            <span style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: 12,
              color: mensajeFacturas.tipo === "exito" ? C.green : C.red,
            }}>
              {mensajeFacturas.texto}
            </span>
          </div>
        )}

        <div className="gx-table-scroll gx-card-mobile" style={{ ...cardStyle, padding: 20, overflowX: "auto" }}>
          {loading && (
            <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>
              Cargando facturas...
            </div>
          )}

          {error && (
            <div style={{ padding: 14, background: C.redBg, borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 12, color: C.red }}>
              No se pudieron cargar las facturas: {error}
            </div>
          )}

          {!loading && !error && facturasFiltradas.length === 0 && (
            <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>
              No hay facturas que coincidan con la búsqueda.
            </div>
          )}

          {!loading && !error && facturasFiltradas.length > 0 && (
            <div style={{ minWidth: 900 }}>
              <div style={{ display: "grid", gridTemplateColumns: "135px 110px 1fr 1fr 100px 100px 110px 110px 190px", gap: 8, padding: "11px 12px", background: C.ink, borderRadius: 7 }}>
                {["FACTURA", "FECHA", "CLIENTE", "VEHÍCULO", "MÉTODO", "ESTADO", "TOTAL", "SALDO", "ACCIONES"].map((h) => (
                  <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.white }}>{h}</span>
                ))}
              </div>

              {facturasFiltradas.map((f) => {
                const cliente = facturaCliente(f);
                const vehiculo = facturaVehiculo(f);
                const estadoStyle =
                  f.estado === "pagada"
                    ? { bg: C.greenBg, color: C.green }
                    : f.estado === "anulada"
                    ? { bg: C.redBg, color: C.red }
                    : { bg: C.orangeBg, color: C.orange };

                return (
                  <div key={f.id} style={{ display: "grid", gridTemplateColumns: "135px 110px 1fr 1fr 100px 100px 110px 110px 190px", gap: 8, alignItems: "center", padding: "12px", borderBottom: `1px solid ${C.border}` }}>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.red }}>{f.numero_factura}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>{f.creado_en ? new Date(f.creado_en).toLocaleDateString("es-DO") : "—"}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 11, color: C.ink }}>{cliente.nombre_completo || "—"}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink }}>{`${vehiculo.marca || ""} ${vehiculo.modelo || ""}`.trim() || "—"} {vehiculo.placa ? `(${vehiculo.placa})` : ""}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, textTransform: "capitalize" }}>{f.metodo_pago || "—"}</span>
                    <span style={{ justifySelf: "start", padding: "4px 7px", borderRadius: 5, background: estadoStyle.bg, color: estadoStyle.color, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, textTransform: "capitalize" }}>{(f.estado || "—").replaceAll("_", " ")}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}>{formatMoney(f.total)}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: Number(f.saldo_pendiente || 0) > 0 ? C.orange : C.green }}>
                      {formatMoney(f.saldo_pendiente ?? (f.estado === "pagada" ? 0 : f.total))}
                    </span>
                    <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                      {(f.estado === "pendiente" || f.estado === "abono_parcial") && (
                        <button
                          onClick={() => {
                            setFacturaPorCobrar(f);
                            setMetodoCobro("efectivo");
                            setTipoCobro("total");
                            setMontoAbono("");
                            setMensajeFacturas(null);
                          }}
                          title="Registrar pago"
                          style={{
                            border: "none",
                            background: C.green,
                            color: C.white,
                            borderRadius: 6,
                            padding: "7px 9px",
                            cursor: "pointer",
                            fontFamily: "Inter, sans-serif",
                            fontWeight: 700,
                            fontSize: 9,
                          }}
                        >
                          COBRAR
                        </button>
                      )}
                      <button onClick={() => setFacturaActiva(f)} title="Ver factura" style={{ border: "none", background: C.bg, borderRadius: 6, padding: 7, cursor: "pointer" }}>
                        <Eye size={14} color={C.ink} />
                      </button>
                      <button onClick={() => imprimirComprobante(f)} title="Imprimir" style={{ border: "none", background: C.bg, borderRadius: 6, padding: 7, cursor: "pointer" }}>
                        <Printer size={14} color={C.ink} />
                      </button>
                      <button onClick={() => compartirComprobante(f)} title="Compartir" style={{ border: "none", background: C.greenBg, borderRadius: 6, padding: 7, cursor: "pointer" }}>
                        <Share2 size={14} color={C.green} />
                      </button>
                      {f.estado !== "anulada" && (
                        <button
                          onClick={() => {
                            setFacturaPorAnular(f);
                            setMensajeFacturas(null);
                          }}
                          title="Anular factura"
                          style={{ border: "none", background: C.redBg, borderRadius: 6, padding: 7, cursor: "pointer" }}
                        >
                          <Trash2 size={14} color={C.red} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   PANTALLA 3: INVENTARIO
--------------------------------------------------------- */
function productStatus(stock, stockMinimo) {
  if (stock <= 0) return "Agotado";
  if (stock <= stockMinimo) return "Bajo Stock";
  return "Disponible";
}

const STATUS_STYLE = {
  "Disponible": { bg: C.greenBg, color: C.green },
  "Bajo Stock": { bg: C.orangeBg, color: C.orange },
  "Agotado": { bg: C.redBg, color: C.red },
};

function InventarioScreen() {
  const [filter, setFilter] = useState("Todos");
  const [moveType, setMoveType] = useState("entrada");
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [movimientos, setMovimientos] = useState([]);

  const [busquedaInventario, setBusquedaInventario] = useState("");
  const [buscadorInventarioActivo, setBuscadorInventarioActivo] = useState(false);
  const [mostrarNuevoProducto, setMostrarNuevoProducto] = useState(false);
  const [guardandoProducto, setGuardandoProducto] = useState(false);
  const [mostrarEditarProducto, setMostrarEditarProducto] = useState(false);
  const [guardandoEdicionProducto, setGuardandoEdicionProducto] = useState(false);
  const [mensajeInventario, setMensajeInventario] = useState(null);

  const [productoEditForm, setProductoEditForm] = useState({
    id: null,
    nombre: "",
    codigo_sku: "",
    categoria: "goma",
    marca: "",
    medida_especificacion: "",
    aplica_a: "carro",
    precio_venta: "",
    stock_minimo: "1",
  });

  const [productoForm, setProductoForm] = useState({
    nombre: "",
    codigo_sku: "",
    categoria: "goma",
    marca: "",
    medida_especificacion: "",
    aplica_a: "carro",
    precio_venta: "",
    stock_actual: "0",
    stock_minimo: "1",
  });

  function resetProductoForm() {
    setProductoForm({
      nombre: "",
      codigo_sku: "",
      categoria: "goma",
      marca: "",
      medida_especificacion: "",
      aplica_a: "carro",
      precio_venta: "",
      stock_actual: "0",
      stock_minimo: "1",
    });
  }

  async function guardarNuevoProducto() {
    if (!productoForm.nombre.trim() || !productoForm.categoria || !productoForm.precio_venta) {
      alert("Nombre, categoría y precio de venta son obligatorios.");
      return;
    }

    const precio = Number(productoForm.precio_venta);
    const stockInicial = Math.max(0, parseInt(productoForm.stock_actual || "0", 10));
    const stockMinimo = Math.max(0, parseInt(productoForm.stock_minimo || "0", 10));

    if (!Number.isFinite(precio) || precio < 0) {
      alert("El precio de venta no es válido.");
      return;
    }

    setGuardandoProducto(true);

    const { data, error } = await supabase
      .from("productos")
      .insert({
        nombre: productoForm.nombre.trim(),
        codigo_sku: productoForm.codigo_sku.trim() || null,
        categoria: productoForm.categoria,
        marca: productoForm.marca.trim() || null,
        medida_especificacion: productoForm.medida_especificacion.trim() || null,
        aplica_a: productoForm.aplica_a,
        precio_venta: precio,
        stock_actual: stockInicial,
        stock_minimo: stockMinimo,
      })
      .select()
      .single();

    if (error) {
      alert("No se pudo crear el producto: " + error.message);
      setGuardandoProducto(false);
      return;
    }

    setProductos((prev) => [...prev, data].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setSelectedProductId(data.id);
    setMostrarNuevoProducto(false);
    resetProductoForm();
    setGuardandoProducto(false);
  }


  function abrirEditarProducto(producto) {
    setProductoEditForm({
      id: producto.id,
      nombre: producto.nombre || "",
      codigo_sku: producto.codigo_sku || "",
      categoria: producto.categoria || "goma",
      marca: producto.marca || "",
      medida_especificacion: producto.medida_especificacion || "",
      aplica_a: producto.aplica_a || "carro",
      precio_venta: String(producto.precio_venta ?? ""),
      stock_minimo: String(producto.stock_minimo ?? 0),
    });
    setMensajeInventario(null);
    setMostrarEditarProducto(true);
  }

  async function guardarEdicionProducto() {
    if (!productoEditForm.id) return;

    if (!productoEditForm.nombre.trim() || !productoEditForm.categoria || !productoEditForm.precio_venta) {
      setMensajeInventario({
        tipo: "error",
        texto: "Nombre, categoría y precio de venta son obligatorios.",
      });
      return;
    }

    const precio = Number(productoEditForm.precio_venta);
    const stockMinimo = Math.max(0, parseInt(productoEditForm.stock_minimo || "0", 10));

    if (!Number.isFinite(precio) || precio < 0) {
      setMensajeInventario({
        tipo: "error",
        texto: "El precio de venta no es válido.",
      });
      return;
    }

    setGuardandoEdicionProducto(true);
    setMensajeInventario(null);

    const { data, error } = await supabase
      .from("productos")
      .update({
        nombre: productoEditForm.nombre.trim(),
        codigo_sku: productoEditForm.codigo_sku.trim() || null,
        categoria: productoEditForm.categoria,
        marca: productoEditForm.marca.trim() || null,
        medida_especificacion: productoEditForm.medida_especificacion.trim() || null,
        aplica_a: productoEditForm.aplica_a,
        precio_venta: precio,
        stock_minimo: stockMinimo,
      })
      .eq("id", productoEditForm.id)
      .select()
      .single();

    if (error) {
      setMensajeInventario({
        tipo: "error",
        texto: "No se pudo editar el producto: " + error.message,
      });
      setGuardandoEdicionProducto(false);
      return;
    }

    setProductos((prev) =>
      prev
        .map((p) => (p.id === data.id ? { ...p, ...data } : p))
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
    );

    setMostrarEditarProducto(false);
    setMensajeInventario({
      tipo: "exito",
      texto: `${data.nombre} actualizado correctamente.`,
    });
    setGuardandoEdicionProducto(false);
  }

  async function cargarProductos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("productos")
      .select("*")
      .order("nombre", { ascending: true });
    if (error) setError(error.message);
    else setProductos(data || []);
    setLoading(false);
  }

  async function cargarMovimientos() {
    const { data } = await supabase
      .from("movimientos_inventario")
      .select("id, tipo_movimiento, cantidad, motivo, creado_en, productos(nombre)")
      .order("creado_en", { ascending: false })
      .limit(5);
    setMovimientos(data || []);
  }

  useEffect(() => {
    cargarProductos();
    cargarMovimientos();
  }, []);

  async function registrarAjuste() {
    if (!selectedProductId || !cantidad) {
      alert("Selecciona un producto y una cantidad primero.");
      return;
    }
    const cantidadNum = parseInt(cantidad, 10);
    if (!Number.isFinite(cantidadNum) || cantidadNum <= 0) {
      alert("La cantidad debe ser un número entero mayor que 0.");
      return;
    }

    const producto = productos.find((p) => p.id === selectedProductId);
    if (!producto) {
      alert("No se encontró el producto seleccionado.");
      return;
    }

    if (moveType === "salida" && Number(producto.stock_actual) < cantidadNum) {
      alert(`Stock insuficiente. Disponible: ${producto.stock_actual} unidad(es).`);
      return;
    }

    const nuevoStock =
      moveType === "entrada"
        ? Number(producto.stock_actual) + cantidadNum
        : Number(producto.stock_actual) - cantidadNum;

    const { error: errProd } = await supabase
      .from("productos")
      .update({
        stock_actual: nuevoStock,
        ultima_entrada: moveType === "entrada" ? new Date().toISOString() : producto.ultima_entrada,
      })
      .eq("id", selectedProductId);

    if (errProd) {
      alert("No se pudo actualizar el stock: " + errProd.message);
      return;
    }

    const { error: errMov } = await supabase.from("movimientos_inventario").insert({
      producto_id: selectedProductId,
      tipo_movimiento: moveType,
      cantidad: cantidadNum,
      motivo: motivo || null,
    });
    if (errMov) {
      alert("Error al registrar el movimiento: " + errMov.message);
      return;
    }
    setCantidad("");
    setMotivo("");
    cargarProductos();
    cargarMovimientos();
  }

  const productosFiltrados = productos.filter((p) => {
    const aplicaFiltro = filter === "Todos" || p.aplica_a === filter.toLowerCase() || p.aplica_a === "ambos";
    const texto = `${p.nombre || ""} ${p.codigo_sku || ""} ${p.categoria || ""} ${p.marca || ""} ${p.medida_especificacion || ""} ${p.aplica_a || ""}`.toLowerCase();
    return aplicaFiltro && texto.includes(busquedaInventario.toLowerCase());
  });

  const editarProductoModal = mostrarEditarProducto ? (
    <Modal
      title="Editar producto"
      subtitle="Corrige los datos del producto. El stock actual se modifica únicamente desde Entrada / Salida para conservar el historial."
      onClose={() => {
        if (!guardandoEdicionProducto) setMostrarEditarProducto(false);
      }}
      width={760}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          <FormField
            label="Nombre del producto"
            required
            value={productoEditForm.nombre}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, nombre: v }))}
          />

          <FormField
            label="Código / SKU"
            value={productoEditForm.codigo_sku}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, codigo_sku: v.toUpperCase() }))}
          />

          <div>
            <label style={labelStyle()}>Categoría *</label>
            <select
              value={productoEditForm.categoria}
              onChange={(e) => setProductoEditForm((f) => ({ ...f, categoria: e.target.value }))}
              style={inputStyle()}
            >
              <option value="goma">Goma</option>
              <option value="camara">Cámara</option>
              <option value="valvula">Válvula</option>
              <option value="parche">Parche</option>
              <option value="aro">Aro</option>
              <option value="liquido_sellante">Líquido sellante</option>
              <option value="herramienta">Herramienta</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <FormField
            label="Marca"
            value={productoEditForm.marca}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, marca: v }))}
          />

          <FormField
            label="Medida / especificación"
            value={productoEditForm.medida_especificacion}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, medida_especificacion: v }))}
          />

          <div>
            <label style={labelStyle()}>Compatible con *</label>
            <select
              value={productoEditForm.aplica_a}
              onChange={(e) => setProductoEditForm((f) => ({ ...f, aplica_a: e.target.value }))}
              style={inputStyle()}
            >
              <option value="carro">Vehículo de 4 ruedas</option>
              <option value="moto">Motocicleta</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>

          <FormField
            label="Precio de venta (RD$)"
            required
            type="number"
            value={productoEditForm.precio_venta}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, precio_venta: v }))}
          />

          <FormField
            label="Stock mínimo"
            type="number"
            value={productoEditForm.stock_minimo}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, stock_minimo: v }))}
          />
        </div>

        <div style={{ padding: 11, background: C.orangeBg, borderRadius: 8, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.orange }}>
          Stock actual: {productos.find((p) => p.id === productoEditForm.id)?.stock_actual ?? 0} uds. Para corregir existencias usa Entrada / Salida de Stock; no se edita directamente aquí.
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button
            onClick={() => setMostrarEditarProducto(false)}
            disabled={guardandoEdicionProducto}
            style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}
          >
            CANCELAR
          </button>

          <button
            onClick={guardarEdicionProducto}
            disabled={guardandoEdicionProducto}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: guardandoEdicionProducto ? "default" : "pointer", opacity: guardandoEdicionProducto ? 0.65 : 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
          >
            <Save size={14} /> {guardandoEdicionProducto ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
          </button>
        </div>
      </div>
    </Modal>
  ) : null;

  const nuevoProductoModal = mostrarNuevoProducto ? (
    <Modal
      title="Registrar nuevo producto"
      subtitle="Agrega una goma, accesorio o producto de taller al inventario."
      onClose={() => { if (!guardandoProducto) setMostrarNuevoProducto(false); }}
      width={720}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          <FormField label="Nombre del producto" required value={productoForm.nombre} onChange={(v) => setProductoForm((f) => ({ ...f, nombre: v }))} placeholder="Ej. Goodyear Assurance 195/65R15" />
          <FormField label="Código / SKU" value={productoForm.codigo_sku} onChange={(v) => setProductoForm((f) => ({ ...f, codigo_sku: v.toUpperCase() }))} placeholder="Ej. NEU-19565" />

          <div>
            <label style={labelStyle()}>Categoría *</label>
            <select
              value={productoForm.categoria}
              onChange={(e) => setProductoForm((f) => ({ ...f, categoria: e.target.value }))}
              style={inputStyle()}
            >
              <option value="goma">Goma</option>
              <option value="camara">Cámara</option>
              <option value="valvula">Válvula</option>
              <option value="parche">Parche</option>
              <option value="aro">Aro</option>
              <option value="liquido_sellante">Líquido sellante</option>
              <option value="herramienta">Herramienta</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <FormField label="Marca" value={productoForm.marca} onChange={(v) => setProductoForm((f) => ({ ...f, marca: v }))} placeholder="Goodyear" />
          <FormField label="Medida / especificación" value={productoForm.medida_especificacion} onChange={(v) => setProductoForm((f) => ({ ...f, medida_especificacion: v }))} placeholder="195/65R15" />
          <div>
            <label style={labelStyle()}>Aplica a</label>
            <select value={productoForm.aplica_a} onChange={(e) => setProductoForm((f) => ({ ...f, aplica_a: e.target.value }))} style={inputStyle()}>
              <option value="carro">Carro</option>
              <option value="moto">Moto</option>
              <option value="ambos">Ambos</option>
            </select>
          </div>
          <FormField label="Precio de venta (RD$)" required type="number" value={productoForm.precio_venta} onChange={(v) => setProductoForm((f) => ({ ...f, precio_venta: v }))} placeholder="4500" />
          <FormField label="Stock inicial" type="number" value={productoForm.stock_actual} onChange={(v) => setProductoForm((f) => ({ ...f, stock_actual: v }))} placeholder="10" />
          <FormField label="Stock mínimo" type="number" value={productoForm.stock_minimo} onChange={(v) => setProductoForm((f) => ({ ...f, stock_minimo: v }))} placeholder="2" />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={() => setMostrarNuevoProducto(false)} disabled={guardandoProducto} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
            CANCELAR
          </button>
          <button onClick={guardarNuevoProducto} disabled={guardandoProducto} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: guardandoProducto ? "default" : "pointer", opacity: guardandoProducto ? 0.6 : 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>
            <Save size={14} /> {guardandoProducto ? "GUARDANDO..." : "GUARDAR PRODUCTO"}
          </button>
        </div>
      </div>
    </Modal>
  ) : null;

  return (
    <>
      {nuevoProductoModal}
      {editarProductoModal}
      <PageHeader title="Inventario de Taller" subtitle="Busque, edite y ajuste gomas y accesorios para motocicletas y automóviles." />

      {mensajeInventario && (
        <div style={{ padding: "14px 32px 0" }}>
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: mensajeInventario.tipo === "exito" ? C.greenBg : C.redBg,
              border: `1px solid ${mensajeInventario.tipo === "exito" ? "#C8E6C9" : "#FFCDD2"}`,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: 12,
                color: mensajeInventario.tipo === "exito" ? C.green : C.red,
              }}
            >
              {mensajeInventario.texto}
            </span>
          </div>
        </div>
      )}

      <div className="gx-responsive-wrap" style={{ padding: 32, display: "flex", gap: 24, flexWrap: "wrap" }}>
        {/* Left */}
        <div className="gx-wide-column gx-card-mobile" style={{ ...cardStyle, flex: "2 1 500px", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div style={{ position: "relative", minWidth: 260, flex: "1 1 260px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, background: C.bg, borderRadius: 8 }}>
                <Search size={16} color="#9E9E9E" />
                <input
                  value={busquedaInventario}
                  onFocus={() => setBuscadorInventarioActivo(true)}
                  onBlur={() => setTimeout(() => setBuscadorInventarioActivo(false), 180)}
                  onChange={(e) => {
                    setBusquedaInventario(e.target.value);
                    setBuscadorInventarioActivo(true);
                  }}
                  placeholder="Buscar producto, SKU, marca, medida o categoría..."
                  style={{ border: "none", background: "transparent", outline: "none", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink, width: "100%" }}
                />
                {busquedaInventario && (
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setBusquedaInventario("");
                      setBuscadorInventarioActivo(true);
                    }}
                    title="Limpiar búsqueda"
                    style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2 }}
                  >
                    <X size={14} color={C.sub} />
                  </button>
                )}
              </div>

              {buscadorInventarioActivo && (
                <div
                  style={{
                    position: "absolute",
                    zIndex: 30,
                    top: "calc(100% + 5px)",
                    left: 0,
                    right: 0,
                    maxHeight: 260,
                    overflowY: "auto",
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    borderRadius: 8,
                    boxShadow: "0 8px 22px rgba(0,0,0,0.12)",
                  }}
                >
                  {productosFiltrados.length === 0 ? (
                    <div style={{ padding: 12, fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                      No hay productos que coincidan.
                    </div>
                  ) : (
                    productosFiltrados.map((p) => (
                      <div
                        key={p.id}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setBusquedaInventario(p.nombre || "");
                          setSelectedProductId(p.id);
                          setBuscadorInventarioActivo(false);
                        }}
                        style={{
                          padding: "10px 12px",
                          borderBottom: `1px solid ${C.border}`,
                          cursor: "pointer",
                          background: selectedProductId === p.id ? C.orangeBg : C.white,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>
                              {p.nombre}
                            </div>
                            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub, marginTop: 3 }}>
                              {p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`}
                              {" • "}{p.marca || "Sin marca"}
                              {p.medida_especificacion ? ` • ${p.medida_especificacion}` : ""}
                              {" • "}{p.aplica_a === "moto" ? "Moto" : p.aplica_a === "carro" ? "Carro" : "Ambos"}
                            </div>
                          </div>
                          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, whiteSpace: "nowrap" }}>
                            {p.stock_actual} uds
                          </strong>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {["Todos", "Carro", "Moto"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: "6px 12px", borderRadius: 20, cursor: "pointer",
                    background: filter === f ? C.red : C.bg,
                    border: filter === f ? "none" : `1px solid ${C.border}`,
                    fontFamily: "Inter, sans-serif", fontWeight: filter === f ? 700 : 600, fontSize: 12,
                    color: filter === f ? C.white : C.sub,
                  }}
                >
                  {f}
                </button>
              ))}
              <button
                onClick={() => { resetProductoForm(); setMostrarNuevoProducto(true); }}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 10px", borderRadius: 20, cursor: "pointer", background: C.red, border: "none", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
              >
                <PackagePlus size={13} /> NUEVO PRODUCTO
              </button>
            </div>
          </div>

          <div>
            <div style={{ display: "flex", padding: 12, background: C.ink, borderRadius: 6, gap: 8 }}>
              <span style={{ width: 44 }} />
              <span style={{ flex: 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>NEUMÁTICO / DETALLE</span>
              <span style={{ flex: "0 0 100px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>DISPONIBILIDAD</span>
              <span style={{ flex: "0 0 110px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>ESTADO</span>
              <span style={{ flex: "0 0 70px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>EDITAR</span>
            </div>
            {loading && (
              <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>Cargando inventario...</div>
            )}
            {error && (
              <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 13, color: C.red }}>Error: {error}</div>
            )}
            {!loading && !error && productosFiltrados.length === 0 && (
              <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>
                No hay productos todavía. Agrégalos desde Supabase (tabla "productos") o desde un panel de administración.
              </div>
            )}
            {productosFiltrados.map((p) => {
              const status = productStatus(p.stock_actual, p.stock_minimo);
              const s = STATUS_STYLE[status];
              const isSelected = selectedProductId === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProductId(p.id)}
                  style={{
                    display: "flex", alignItems: "center", padding: 12, borderBottom: `1px solid ${C.border}`, gap: 8,
                    cursor: "pointer", background: isSelected ? C.orangeBg : "transparent",
                  }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 6, background: "#D9D9D9", flexShrink: 0 }} />
                  <div style={{ flex: 1, paddingLeft: 12 }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.ink }}>{p.nombre}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                      Código: {p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`} • Categoría: {(p.categoria || "—").replaceAll("_", " ")} • Marca: {p.marca || "—"} • Medida: {p.medida_especificacion || "—"}
                    </div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: p.aplica_a === "moto" ? C.orange : p.aplica_a === "carro" ? C.red : C.green, marginTop: 3 }}>
                      Aplica a: {p.aplica_a === "moto" ? "Motocicleta" : p.aplica_a === "carro" ? "Vehículo de 4 ruedas" : "Ambos"}
                    </div>
                  </div>
                  <span style={{ flex: "0 0 100px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{p.stock_actual} uds</span>
                  <div style={{ flex: "0 0 110px", display: "flex", justifyContent: "center" }}>
                    <span style={{ background: s.bg, color: s.color, borderRadius: 6, padding: "4px 10px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>{status}</span>
                  </div>
                  <div style={{ flex: "0 0 70px", display: "flex", justifyContent: "center" }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        abrirEditarProducto(p);
                      }}
                      title="Editar producto"
                      style={{
                        width: 34,
                        height: 34,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: `1px solid ${C.border}`,
                        background: C.white,
                        borderRadius: 7,
                        cursor: "pointer",
                      }}
                    >
                      <Pencil size={14} color={C.ink} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right */}
        <div className="gx-side-column" style={{ display: "flex", flexDirection: "column", gap: 20, flex: "1 1 320px", maxWidth: 360 }}>
          <div style={{ ...cardStyle, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink }}>Entrada / Salida de Stock</div>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>
              {selectedProductId
                ? `Producto seleccionado: ${productos.find((p) => p.id === selectedProductId)?.nombre || ""}`
                : "Haz clic en un producto de la lista para seleccionarlo."}
            </div>
            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.sub, marginBottom: 6 }}>Tipo de Movimiento</div>
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  onClick={() => setMoveType("entrada")}
                  style={{ flex: 1, padding: 10, borderRadius: 6, border: "none", cursor: "pointer", background: moveType === "entrada" ? C.greenBg : C.bg, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: moveType === "entrada" ? C.green : C.ink }}
                >
                  Entrada (+)
                </button>
                <button
                  onClick={() => setMoveType("salida")}
                  style={{ flex: 1, padding: 10, borderRadius: 6, border: "none", cursor: "pointer", background: moveType === "salida" ? C.redBg : C.bg, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: moveType === "salida" ? C.red : C.ink }}
                >
                  Salida (-)
                </button>
              </div>
            </div>
            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.sub, marginBottom: 6 }}>Cantidad a ajustar</div>
              <input
                type="number"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder="10"
                style={{ width: "100%", boxSizing: "border-box", padding: 12, background: C.bg, border: "none", borderRadius: 6, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink }}
              />
            </div>
            <div>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.sub, marginBottom: 6 }}>Justificación / Factura Suplidor</div>
              <input
                type="text"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ej: Compra a Distribuidor Pirelli SA..."
                style={{ width: "100%", boxSizing: "border-box", padding: 12, background: C.bg, border: "none", borderRadius: 6, fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink }}
              />
            </div>
            <button
              onClick={registrarAjuste}
              style={{ padding: 12, background: C.red, border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.white }}
            >
              REGISTRAR AJUSTE
            </button>
          </div>

          <div style={{ ...cardStyle, padding: 16 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink, marginBottom: 12 }}>Últimos Movimientos</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {movimientos.length === 0 && (
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Sin movimientos registrados aún.</span>
              )}
              {movimientos.map((m) => (
                <div key={m.id} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                    {m.productos?.nombre || "Producto"} ({m.tipo_movimiento === "entrada" ? "+" : "-"}{m.cantidad})
                  </span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 11, color: m.tipo_movimiento === "entrada" ? C.green : C.red }}>
                    {m.motivo || "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   PANTALLA 4: CLIENTES
--------------------------------------------------------- */
function ClientesScreen() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [vehiculos, setVehiculos] = useState([]);
  const [historial, setHistorial] = useState([]);

  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);
  const [mostrarNuevoVehiculo, setMostrarNuevoVehiculo] = useState(false);
  const [mostrarEditarCliente, setMostrarEditarCliente] = useState(false);
  const [mostrarEditarVehiculo, setMostrarEditarVehiculo] = useState(false);

  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [guardandoVehiculo, setGuardandoVehiculo] = useState(false);
  const [guardandoEdicionCliente, setGuardandoEdicionCliente] = useState(false);
  const [guardandoEdicionVehiculo, setGuardandoEdicionVehiculo] = useState(false);

  const [nuevoCliente, setNuevoCliente] = useState({
    nombre_completo: "",
    cedula_rnc: "",
    telefono: "",
  });

  const [nuevoVehiculo, setNuevoVehiculo] = useState({
    tipo: "carro",
    marca: "",
    modelo: "",
    placa: "",
    subtipo: "",
  });

  const [clienteEditForm, setClienteEditForm] = useState({
    nombre_completo: "",
    cedula_rnc: "",
    telefono: "",
  });

  const [vehiculoEditForm, setVehiculoEditForm] = useState({
    id: null,
    tipo: "carro",
    marca: "",
    modelo: "",
    placa: "",
    subtipo: "",
  });

  const [mensajeClientes, setMensajeClientes] = useState(null);

  async function cargarClientes() {
    setLoading(true);
    const { data, error } = await supabase
      .from("clientes")
      .select("*")
      .order("creado_en", { ascending: false });

    if (error) {
      setMensajeClientes({ tipo: "error", texto: "No se pudieron cargar los clientes: " + error.message });
      setClientes([]);
    } else {
      setClientes(data || []);
      if (!selectedId && data?.length) setSelectedId(data[0].id);
    }

    setLoading(false);
  }

  async function cargarDetalle(clienteId) {
    if (!clienteId) {
      setVehiculos([]);
      setHistorial([]);
      return;
    }

    const { data: vData, error: vError } = await supabase
      .from("vehiculos")
      .select("*")
      .eq("cliente_id", clienteId)
      .order("creado_en", { ascending: false });

    if (vError) {
      setMensajeClientes({ tipo: "error", texto: "No se pudieron cargar los vehículos: " + vError.message });
    }
    setVehiculos(vData || []);

    const { data: fData, error: fError } = await supabase
      .from("facturas")
      .select(`
        id,
        numero_factura,
        total,
        monto_pagado,
        saldo_pendiente,
        estado,
        creado_en,
        factura_items (
          descripcion_servicio,
          productos (nombre)
        )
      `)
      .eq("cliente_id", clienteId)
      .order("creado_en", { ascending: false });

    if (fError) {
      setMensajeClientes({ tipo: "error", texto: "No se pudo cargar el historial: " + fError.message });
    }
    setHistorial(fData || []);
  }

  useEffect(() => {
    cargarClientes();
  }, []);

  useEffect(() => {
    cargarDetalle(selectedId);
  }, [selectedId]);

  async function crearClienteDesdeDirectorio() {
    if (!nuevoCliente.nombre_completo.trim()) {
      setMensajeClientes({ tipo: "error", texto: "El nombre completo es obligatorio." });
      return;
    }

    setGuardandoCliente(true);
    setMensajeClientes(null);

    const { data, error } = await supabase
      .from("clientes")
      .insert({
        nombre_completo: nuevoCliente.nombre_completo.trim(),
        cedula_rnc: nuevoCliente.cedula_rnc.trim() || null,
        telefono: nuevoCliente.telefono.trim() || null,
      })
      .select()
      .single();

    if (error) {
      setMensajeClientes({ tipo: "error", texto: "No se pudo crear el cliente: " + error.message });
      setGuardandoCliente(false);
      return;
    }

    setClientes((prev) => [data, ...prev]);
    setSelectedId(data.id);
    setNuevoCliente({ nombre_completo: "", cedula_rnc: "", telefono: "" });
    setMostrarNuevoCliente(false);
    setMensajeClientes({ tipo: "exito", texto: "Cliente registrado correctamente." });
    setGuardandoCliente(false);
  }

  async function crearVehiculoParaCliente() {
    if (!selectedId) {
      setMensajeClientes({ tipo: "error", texto: "Selecciona un cliente primero." });
      return;
    }

    if (!nuevoVehiculo.marca.trim() || !nuevoVehiculo.modelo.trim()) {
      setMensajeClientes({ tipo: "error", texto: "Marca y modelo son obligatorios." });
      return;
    }

    setGuardandoVehiculo(true);
    setMensajeClientes(null);

    const { data, error } = await supabase
      .from("vehiculos")
      .insert({
        cliente_id: selectedId,
        tipo: nuevoVehiculo.tipo,
        marca: nuevoVehiculo.marca.trim(),
        modelo: nuevoVehiculo.modelo.trim(),
        placa: nuevoVehiculo.placa.trim() || null,
        subtipo: nuevoVehiculo.subtipo.trim() || null,
      })
      .select()
      .single();

    if (error) {
      setMensajeClientes({ tipo: "error", texto: "No se pudo registrar el vehículo: " + error.message });
      setGuardandoVehiculo(false);
      return;
    }

    setVehiculos((prev) => [data, ...prev]);
    setNuevoVehiculo({ tipo: "carro", marca: "", modelo: "", placa: "", subtipo: "" });
    setMostrarNuevoVehiculo(false);
    setMensajeClientes({ tipo: "exito", texto: "Vehículo registrado correctamente." });
    setGuardandoVehiculo(false);
  }

  function abrirEditarCliente() {
    const cliente = clientes.find((c) => c.id === selectedId);
    if (!cliente) return;

    setClienteEditForm({
      nombre_completo: cliente.nombre_completo || "",
      cedula_rnc: cliente.cedula_rnc || "",
      telefono: cliente.telefono || "",
    });
    setMensajeClientes(null);
    setMostrarEditarCliente(true);
  }

  async function guardarEdicionCliente() {
    if (!selectedId) return;

    if (!clienteEditForm.nombre_completo.trim()) {
      setMensajeClientes({ tipo: "error", texto: "El nombre del cliente es obligatorio." });
      return;
    }

    setGuardandoEdicionCliente(true);
    setMensajeClientes(null);

    const { data, error } = await supabase
      .from("clientes")
      .update({
        nombre_completo: clienteEditForm.nombre_completo.trim(),
        cedula_rnc: clienteEditForm.cedula_rnc.trim() || null,
        telefono: clienteEditForm.telefono.trim() || null,
      })
      .eq("id", selectedId)
      .select()
      .single();

    if (error) {
      setMensajeClientes({ tipo: "error", texto: "No se pudo actualizar el cliente: " + error.message });
      setGuardandoEdicionCliente(false);
      return;
    }

    setClientes((prev) => prev.map((c) => (c.id === selectedId ? { ...c, ...data } : c)));
    setMostrarEditarCliente(false);
    setMensajeClientes({ tipo: "exito", texto: "Datos del cliente actualizados correctamente." });
    setGuardandoEdicionCliente(false);
  }

  function abrirEditarVehiculo(v) {
    setVehiculoEditForm({
      id: v.id,
      tipo: v.tipo || "carro",
      marca: v.marca || "",
      modelo: v.modelo || "",
      placa: v.placa || "",
      subtipo: v.subtipo || "",
    });
    setMensajeClientes(null);
    setMostrarEditarVehiculo(true);
  }

  async function guardarEdicionVehiculo() {
    if (!vehiculoEditForm.id) return;

    if (!vehiculoEditForm.marca.trim() || !vehiculoEditForm.modelo.trim()) {
      setMensajeClientes({ tipo: "error", texto: "Marca y modelo son obligatorios." });
      return;
    }

    setGuardandoEdicionVehiculo(true);
    setMensajeClientes(null);

    const { data, error } = await supabase
      .from("vehiculos")
      .update({
        tipo: vehiculoEditForm.tipo,
        marca: vehiculoEditForm.marca.trim(),
        modelo: vehiculoEditForm.modelo.trim(),
        placa: vehiculoEditForm.placa.trim() || null,
        subtipo: vehiculoEditForm.subtipo.trim() || null,
      })
      .eq("id", vehiculoEditForm.id)
      .select()
      .single();

    if (error) {
      setMensajeClientes({ tipo: "error", texto: "No se pudo actualizar el vehículo: " + error.message });
      setGuardandoEdicionVehiculo(false);
      return;
    }

    setVehiculos((prev) =>
      prev.map((v) => (v.id === vehiculoEditForm.id ? { ...v, ...data } : v))
    );
    setMostrarEditarVehiculo(false);
    setMensajeClientes({ tipo: "exito", texto: "Vehículo actualizado correctamente." });
    setGuardandoEdicionVehiculo(false);
  }

  const clientesFiltrados = clientes.filter((c) =>
    (c.nombre_completo || "").toLowerCase().includes(busqueda.toLowerCase()) ||
    (c.cedula_rnc || "").includes(busqueda) ||
    (c.telefono || "").includes(busqueda)
  );

  const clienteActivo = clientes.find((c) => c.id === selectedId);

  const nuevoClienteModal = mostrarNuevoCliente ? (
    <Modal
      title="Registrar cliente"
      subtitle="Crea un nuevo cliente en GomaExpress."
      onClose={() => !guardandoCliente && setMostrarNuevoCliente(false)}
      width={560}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <FormField label="Nombre completo" required value={nuevoCliente.nombre_completo} onChange={(v) => setNuevoCliente((f) => ({ ...f, nombre_completo: v }))} placeholder="Juan Pérez" />
        <FormField label="Cédula / RNC" value={nuevoCliente.cedula_rnc} onChange={(v) => setNuevoCliente((f) => ({ ...f, cedula_rnc: v }))} placeholder="001-0000000-0" />
        <FormField label="Teléfono" value={nuevoCliente.telefono} onChange={(v) => setNuevoCliente((f) => ({ ...f, telefono: v }))} placeholder="809-000-0000" />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={() => setMostrarNuevoCliente(false)} disabled={guardandoCliente} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>
            CANCELAR
          </button>
          <button onClick={crearClienteDesdeDirectorio} disabled={guardandoCliente} style={{ padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>
            {guardandoCliente ? "GUARDANDO..." : "GUARDAR CLIENTE"}
          </button>
        </div>
      </div>
    </Modal>
  ) : null;

  const nuevoVehiculoModal = mostrarNuevoVehiculo ? (
    <Modal
      title="Agregar vehículo"
      subtitle={`Vehículo para ${clienteActivo?.nombre_completo || "el cliente seleccionado"}.`}
      onClose={() => !guardandoVehiculo && setMostrarNuevoVehiculo(false)}
      width={650}
    >
      <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <div>
          <label style={labelStyle()}>Tipo *</label>
          <select value={nuevoVehiculo.tipo} onChange={(e) => setNuevoVehiculo((f) => ({ ...f, tipo: e.target.value }))} style={inputStyle()}>
            <option value="carro">Carro</option>
            <option value="moto">Motocicleta</option>
          </select>
        </div>
        <FormField label="Marca" required value={nuevoVehiculo.marca} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, marca: v }))} placeholder="Toyota" />
        <FormField label="Modelo" required value={nuevoVehiculo.modelo} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, modelo: v }))} placeholder="Corolla" />
        <FormField label="Placa" value={nuevoVehiculo.placa} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, placa: v }))} placeholder="A000000" />
        <FormField label="Subtipo" value={nuevoVehiculo.subtipo} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, subtipo: v }))} placeholder="Sedán, SUV, scooter..." />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <button onClick={() => setMostrarNuevoVehiculo(false)} disabled={guardandoVehiculo} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>
          CANCELAR
        </button>
        <button onClick={crearVehiculoParaCliente} disabled={guardandoVehiculo} style={{ padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>
          {guardandoVehiculo ? "GUARDANDO..." : "GUARDAR VEHÍCULO"}
        </button>
      </div>
    </Modal>
  ) : null;

  const editarClienteModal = mostrarEditarCliente ? (
    <Modal
      title="Editar datos del cliente"
      subtitle="Actualiza la información general del cliente."
      onClose={() => !guardandoEdicionCliente && setMostrarEditarCliente(false)}
      width={560}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <FormField label="Nombre completo" required value={clienteEditForm.nombre_completo} onChange={(v) => setClienteEditForm((f) => ({ ...f, nombre_completo: v }))} />
        <FormField label="Cédula / RNC" value={clienteEditForm.cedula_rnc} onChange={(v) => setClienteEditForm((f) => ({ ...f, cedula_rnc: v }))} />
        <FormField label="Teléfono" value={clienteEditForm.telefono} onChange={(v) => setClienteEditForm((f) => ({ ...f, telefono: v }))} />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button onClick={() => setMostrarEditarCliente(false)} disabled={guardandoEdicionCliente} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>
            CANCELAR
          </button>
          <button onClick={guardarEdicionCliente} disabled={guardandoEdicionCliente} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>
            <Save size={14} /> {guardandoEdicionCliente ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
          </button>
        </div>
      </div>
    </Modal>
  ) : null;

  const editarVehiculoModal = mostrarEditarVehiculo ? (
    <Modal
      title="Editar vehículo"
      subtitle="Actualiza los datos del vehículo seleccionado."
      onClose={() => !guardandoEdicionVehiculo && setMostrarEditarVehiculo(false)}
      width={650}
    >
      <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        <div>
          <label style={labelStyle()}>Tipo *</label>
          <select value={vehiculoEditForm.tipo} onChange={(e) => setVehiculoEditForm((f) => ({ ...f, tipo: e.target.value }))} style={inputStyle()}>
            <option value="carro">Carro</option>
            <option value="moto">Motocicleta</option>
          </select>
        </div>
        <FormField label="Marca" required value={vehiculoEditForm.marca} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, marca: v }))} />
        <FormField label="Modelo" required value={vehiculoEditForm.modelo} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, modelo: v }))} />
        <FormField label="Placa" value={vehiculoEditForm.placa} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, placa: v }))} />
        <FormField label="Subtipo" value={vehiculoEditForm.subtipo} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, subtipo: v }))} placeholder="Sedán, SUV, scooter..." />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <button onClick={() => setMostrarEditarVehiculo(false)} disabled={guardandoEdicionVehiculo} style={{ padding: "10px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>
          CANCELAR
        </button>
        <button onClick={guardarEdicionVehiculo} disabled={guardandoEdicionVehiculo} style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>
          <Save size={14} /> {guardandoEdicionVehiculo ? "GUARDANDO..." : "GUARDAR CAMBIOS"}
        </button>
      </div>
    </Modal>
  ) : null;

  return (
    <>
      {nuevoClienteModal}
      {nuevoVehiculoModal}
      {editarClienteModal}
      {editarVehiculoModal}

      <PageHeader
        title="Directorio de Clientes"
        subtitle="Consulta y administra clientes, vehículos e historial de facturas."
        right={
          <button
            onClick={() => {
              setNuevoCliente({ nombre_completo: "", cedula_rnc: "", telefono: "" });
              setMensajeClientes(null);
              setMostrarNuevoCliente(true);
            }}
            style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 14px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}
          >
            <UserRoundPlus size={15} /> NUEVO CLIENTE
          </button>
        }
      />

      {mensajeClientes && (
        <div style={{ padding: "14px 32px 0" }}>
          <div style={{ padding: 12, borderRadius: 8, background: mensajeClientes.tipo === "exito" ? C.greenBg : C.redBg, border: `1px solid ${mensajeClientes.tipo === "exito" ? "#C8E6C9" : "#FFCDD2"}` }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: mensajeClientes.tipo === "exito" ? C.green : C.red }}>
              {mensajeClientes.texto}
            </span>
          </div>
        </div>
      )}

      <div className="gx-responsive-wrap" style={{ padding: 32, display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div className="gx-side-column gx-card-mobile" style={{ ...cardStyle, padding: 20, flex: "1 1 300px", maxWidth: 340, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 16, color: C.ink }}>Listado General</div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, background: C.bg, borderRadius: 8 }}>
            <Search size={14} color="#9E9E9E" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, teléfono o RNC..."
              style={{ border: "none", background: "transparent", outline: "none", fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink, width: "100%" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {loading && <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Cargando...</span>}

            {!loading && clientesFiltrados.length === 0 && (
              <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>No hay clientes que coincidan.</span>
            )}

            {clientesFiltrados.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedId(c.id);
                  setMensajeClientes(null);
                }}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  cursor: "pointer",
                  background: selectedId === c.id ? C.orangeBg : C.white,
                  border: selectedId === c.id ? `1px solid ${C.orange}` : `1px solid ${C.border}`,
                }}
              >
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink }}>{c.nombre_completo}</div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 4 }}>{c.telefono || "Sin teléfono"}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="gx-wide-column gx-card-mobile" style={{ ...cardStyle, flex: "2 1 600px", padding: 24, display: "flex", flexDirection: "column", gap: 20, overflowX: "auto" }}>
          {!clienteActivo ? (
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.sub }}>Selecciona un cliente para ver su ficha.</div>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 26, background: "#D9D9D9" }} />
                  <div>
                    <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 20, color: C.ink }}>{clienteActivo.nombre_completo}</div>
                    <span style={{ background: C.orangeBg, color: C.orange, borderRadius: 4, padding: "2px 8px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10 }}>Cliente</span>
                  </div>
                </div>

                <button
                  onClick={abrirEditarCliente}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 12, color: C.ink }}
                >
                  <Pencil size={13} /> Editar Datos
                </button>
              </div>

              <div style={{ display: "flex", gap: 32, flexWrap: "wrap", paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                {[
                  ["TELÉFONO", clienteActivo.telefono || "—"],
                  ["RNC / CÉDULA", clienteActivo.cedula_rnc || "—"],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#9E9E9E", textTransform: "uppercase" }}>{label}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink, marginTop: 4 }}>{val}</div>
                  </div>
                ))}
              </div>

              <div style={{ paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink }}>Vehículos Registrados</div>
                  <button
                    onClick={() => {
                      setNuevoVehiculo({ tipo: "carro", marca: "", modelo: "", placa: "", subtipo: "" });
                      setMensajeClientes(null);
                      setMostrarNuevoVehiculo(true);
                    }}
                    style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 9px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.ink }}
                  >
                    <Plus size={13} /> VEHÍCULO
                  </button>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {vehiculos.length === 0 && (
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Sin vehículos registrados.</span>
                  )}

                  {vehiculos.map((v) => {
                    const Icon = v.tipo === "moto" ? Bike : Car;
                    return (
                      <div key={v.id} style={{ display: "flex", gap: 10, padding: 12, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, minWidth: 235, alignItems: "flex-start" }}>
                        <Icon size={16} color={C.red} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>{v.marca} {v.modelo}</div>
                          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>Placa: {v.placa || "—"}</div>
                          {v.subtipo && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>Subtipo: {v.subtipo}</div>}
                        </div>
                        <button
                          onClick={() => abrirEditarVehiculo(v)}
                          title="Editar vehículo"
                          style={{ border: "none", background: C.white, borderRadius: 6, padding: 6, cursor: "pointer" }}
                        >
                          <Pencil size={12} color={C.ink} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
                <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink, marginBottom: 12 }}>Historial de Compras y Servicios</div>

                <div style={{ minWidth: 780 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "90px 115px 1fr 95px 105px 105px", gap: 8, padding: 10, background: C.ink, borderRadius: 6 }}>
                    {["FECHA", "FACTURA", "DETALLE", "ESTADO", "PAGADO", "SALDO"].map((h, i) => (
                      <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.white, textAlign: i >= 4 ? "right" : "left" }}>{h}</span>
                    ))}
                  </div>

                  {historial.length === 0 && (
                    <div style={{ padding: 10, fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Sin facturas registradas.</div>
                  )}

                  {historial.map((h) => (
                    <div key={h.id} style={{ display: "grid", gridTemplateColumns: "90px 115px 1fr 95px 105px 105px", gap: 8, padding: 10, borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                        {new Date(h.creado_en).toLocaleDateString("es-DO")}
                      </span>
                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 11, color: C.red }}>{h.numero_factura}</span>
                      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink }}>
                        {h.factura_items?.map((it) => it.descripcion_servicio || it.productos?.nombre).filter(Boolean).join(", ") || "—"}
                      </span>
                      <span style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        fontSize: 10,
                        color: h.estado === "pagada" ? C.green : h.estado === "anulada" ? C.red : C.orange,
                        textTransform: "capitalize",
                      }}>
                        {(h.estado || "—").replaceAll("_", " ")}
                      </span>
                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.green, textAlign: "right" }}>
                        {formatMoney(h.monto_pagado ?? (h.estado === "pagada" ? h.total : 0))}
                      </span>
                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: Number(h.saldo_pendiente || 0) > 0 ? C.orange : C.sub, textAlign: "right" }}>
                        {formatMoney(h.saldo_pendiente ?? (h.estado === "pagada" ? 0 : h.total))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}


/* ---------------------------------------------------------
   PANTALLA: CAJA / CIERRE DIARIO
--------------------------------------------------------- */
function CajaScreen() {
  const [cajaActual, setCajaActual] = useState(null);
  const [pagosTurno, setPagosTurno] = useState([]);
  const [movimientosCaja, setMovimientosCaja] = useState([]);
  const [cierresRecientes, setCierresRecientes] = useState([]);
  const [cierreDetalle, setCierreDetalle] = useState(null);
  const [pagosDetalle, setPagosDetalle] = useState([]);
  const [movimientosDetalle, setMovimientosDetalle] = useState([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [filtroCierres, setFiltroCierres] = useState("todos");
  const [busquedaCierre, setBusquedaCierre] = useState("");
  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [mensajeCaja, setMensajeCaja] = useState(null);

  const [fondoInicial, setFondoInicial] = useState("");
  const [tipoMovimiento, setTipoMovimiento] = useState("entrada");
  const [montoMovimiento, setMontoMovimiento] = useState("");
  const [conceptoMovimiento, setConceptoMovimiento] = useState("");

  const [efectivoContado, setEfectivoContado] = useState("");
  const [observacionesCierre, setObservacionesCierre] = useState("");
  const [mostrarConfirmarCierre, setMostrarConfirmarCierre] = useState(false);

  async function cargarCaja() {
    setLoading(true);
    setMensajeCaja(null);

    const { data: cajaAbierta, error: errorCaja } = await supabase
      .from("cierres_caja")
      .select("*")
      .eq("estado", "abierta")
      .order("abierto_en", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (errorCaja) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudo consultar la caja: " + errorCaja.message,
      });
      setLoading(false);
      return;
    }

    setCajaActual(cajaAbierta || null);

    if (cajaAbierta) {
      const [pagosRes, movRes] = await Promise.all([
        supabase
          .from("pagos_factura")
          .select("id, factura_id, monto, metodo_pago, nota, creado_en")
          .gte("creado_en", cajaAbierta.abierto_en)
          .order("creado_en", { ascending: true }),
        supabase
          .from("movimientos_caja")
          .select("*")
          .eq("cierre_id", cajaAbierta.id)
          .order("creado_en", { ascending: false }),
      ]);

      if (pagosRes.error) {
        setMensajeCaja({
          tipo: "error",
          texto: "No se pudieron cargar los pagos del turno: " + pagosRes.error.message,
        });
      }
      if (movRes.error) {
        setMensajeCaja({
          tipo: "error",
          texto: "No se pudieron cargar los movimientos de caja: " + movRes.error.message,
        });
      }

      setPagosTurno(pagosRes.data || []);
      setMovimientosCaja(movRes.data || []);
    } else {
      setPagosTurno([]);
      setMovimientosCaja([]);
    }

    const { data: cierresData } = await supabase
      .from("cierres_caja")
      .select("*")
      .eq("estado", "cerrada")
      .order("cerrado_en", { ascending: false })
      .limit(10);

    setCierresRecientes(cierresData || []);
    setLoading(false);
  }

  useEffect(() => {
    cargarCaja();
  }, []);

  const totalEfectivo = pagosTurno
    .filter((p) => p.metodo_pago === "efectivo")
    .reduce((sum, p) => sum + Number(p.monto || 0), 0);

  const totalTarjeta = pagosTurno
    .filter((p) => p.metodo_pago === "tarjeta")
    .reduce((sum, p) => sum + Number(p.monto || 0), 0);

  const totalTransferencia = pagosTurno
    .filter((p) => p.metodo_pago === "transferencia")
    .reduce((sum, p) => sum + Number(p.monto || 0), 0);

  const totalCobrado = totalEfectivo + totalTarjeta + totalTransferencia;

  const entradasManuales = movimientosCaja
    .filter((m) => m.tipo === "entrada")
    .reduce((sum, m) => sum + Number(m.monto || 0), 0);

  const salidasManuales = movimientosCaja
    .filter((m) => m.tipo === "salida")
    .reduce((sum, m) => sum + Number(m.monto || 0), 0);

  const fondo = Number(cajaActual?.fondo_inicial || 0);
  const efectivoEsperado = fondo + totalEfectivo + entradasManuales - salidasManuales;
  const contado = Number(efectivoContado || 0);
  const diferencia = efectivoContado === "" ? 0 : contado - efectivoEsperado;

  async function abrirDetalleCierre(cierre) {
    if (!cierre) return;

    setCierreDetalle(cierre);
    setPagosDetalle([]);
    setMovimientosDetalle([]);
    setCargandoDetalle(true);

    const fechaInicio = cierre.abierto_en;
    const fechaFin = cierre.cerrado_en || new Date().toISOString();

    const [pagosRes, movimientosRes] = await Promise.all([
      supabase
        .from("pagos_factura")
        .select(`
          id,
          factura_id,
          monto,
          metodo_pago,
          nota,
          creado_en,
          facturas (
            id,
            numero_factura,
            total,
            estado,
            clientes (
              id,
              nombre_completo,
              telefono,
              cedula_rnc
            )
          )
        `)
        .gte("creado_en", fechaInicio)
        .lte("creado_en", fechaFin)
        .order("creado_en", { ascending: true }),

      supabase
        .from("movimientos_caja")
        .select("*")
        .eq("cierre_id", cierre.id)
        .order("creado_en", { ascending: true }),
    ]);

    if (pagosRes.error) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudieron cargar los pagos del cierre: " + pagosRes.error.message,
      });
    }

    if (movimientosRes.error) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudieron cargar los movimientos del cierre: " + movimientosRes.error.message,
      });
    }

    setPagosDetalle(pagosRes.data || []);
    setMovimientosDetalle(movimientosRes.data || []);
    setCargandoDetalle(false);
  }

  async function abrirCaja() {
    const fondoNum = Number(fondoInicial || 0);

    if (!Number.isFinite(fondoNum) || fondoNum < 0) {
      setMensajeCaja({ tipo: "error", texto: "Indica un fondo inicial válido." });
      return;
    }

    setProcesando(true);
    setMensajeCaja(null);

    const { data, error } = await supabase
      .from("cierres_caja")
      .insert({
        fondo_inicial: fondoNum,
        estado: "abierta",
        cajero_nombre: CURRENT_OPERATOR.nombre,
      })
      .select()
      .single();

    if (error) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudo abrir la caja: " + error.message,
      });
      setProcesando(false);
      return;
    }

    setCajaActual(data);
    setPagosTurno([]);
    setMovimientosCaja([]);
    setFondoInicial("");
    setMensajeCaja({
      tipo: "exito",
      texto: `Caja abierta correctamente con fondo inicial de ${formatMoney(fondoNum)}.`,
    });
    setProcesando(false);
  }

  async function registrarMovimientoCaja() {
    if (!cajaActual) return;

    const montoNum = Number(montoMovimiento || 0);

    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setMensajeCaja({ tipo: "error", texto: "El monto debe ser mayor que 0." });
      return;
    }

    if (!conceptoMovimiento.trim()) {
      setMensajeCaja({ tipo: "error", texto: "Escribe el concepto del movimiento." });
      return;
    }

    setProcesando(true);
    setMensajeCaja(null);

    const { data, error } = await supabase
      .from("movimientos_caja")
      .insert({
        cierre_id: cajaActual.id,
        tipo: tipoMovimiento,
        monto: montoNum,
        concepto: conceptoMovimiento.trim(),
      })
      .select()
      .single();

    if (error) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudo registrar el movimiento: " + error.message,
      });
      setProcesando(false);
      return;
    }

    setMovimientosCaja((prev) => [data, ...prev]);
    setMontoMovimiento("");
    setConceptoMovimiento("");
    setMensajeCaja({
      tipo: "exito",
      texto: `${tipoMovimiento === "entrada" ? "Entrada" : "Salida"} de ${formatMoney(montoNum)} registrada.`,
    });
    setProcesando(false);
  }

  function solicitarCierre() {
    if (efectivoContado === "") {
      setMensajeCaja({
        tipo: "error",
        texto: "Cuenta el efectivo físico e introduce el monto antes de cerrar.",
      });
      return;
    }

    const contadoNum = Number(efectivoContado);
    if (!Number.isFinite(contadoNum) || contadoNum < 0) {
      setMensajeCaja({
        tipo: "error",
        texto: "El efectivo contado no es válido.",
      });
      return;
    }

    setMostrarConfirmarCierre(true);
  }

  async function cerrarCaja() {
    if (!cajaActual) return;

    setProcesando(true);
    setMensajeCaja(null);

    const contadoNum = Number(efectivoContado || 0);
    const diferenciaFinal = contadoNum - efectivoEsperado;

    const { data, error } = await supabase
      .from("cierres_caja")
      .update({
        estado: "cerrada",
        total_efectivo: totalEfectivo,
        total_tarjeta: totalTarjeta,
        total_transferencia: totalTransferencia,
        total_cobrado: totalCobrado,
        total_entradas: entradasManuales,
        total_salidas: salidasManuales,
        efectivo_esperado: efectivoEsperado,
        efectivo_contado: contadoNum,
        diferencia: diferenciaFinal,
        observaciones: observacionesCierre.trim() || null,
        cerrado_en: new Date().toISOString(),
      })
      .eq("id", cajaActual.id)
      .select()
      .single();

    if (error) {
      setMensajeCaja({
        tipo: "error",
        texto: "No se pudo cerrar la caja: " + error.message,
      });
      setProcesando(false);
      return;
    }

    setMostrarConfirmarCierre(false);
    setCajaActual(null);
    setPagosTurno([]);
    setMovimientosCaja([]);
    setEfectivoContado("");
    setObservacionesCierre("");
    setCierresRecientes((prev) => [data, ...prev].slice(0, 10));
    setMensajeCaja({
      tipo: "exito",
      texto:
        Math.abs(diferenciaFinal) < 0.005
          ? "Caja cerrada correctamente. Cuadre exacto: RD$ 0.00 de diferencia."
          : `Caja cerrada. Diferencia registrada: ${formatMoney(diferenciaFinal)}.`,
    });
    setProcesando(false);
  }

  const estadoDiferencia =
    efectivoContado === ""
      ? null
      : Math.abs(diferencia) < 0.005
      ? "cuadrada"
      : diferencia > 0
      ? "sobrante"
      : "faltante";

  const cierresFiltrados = cierresRecientes.filter((cierre) => {
    const q = busquedaCierre.trim().toLowerCase();
    const diferenciaNum = Number(cierre.diferencia || 0);

    const coincideFiltro =
      filtroCierres === "todos" ||
      (filtroCierres === "cuadrados" && Math.abs(diferenciaNum) < 0.005) ||
      (filtroCierres === "diferencias" && Math.abs(diferenciaNum) >= 0.005);

    const coincideTexto =
      !q ||
      String(cierre.id).includes(q) ||
      (cierre.observaciones || "").toLowerCase().includes(q) ||
      (cierre.cajero_nombre || "").toLowerCase().includes(q) ||
      (cierre.cerrado_en
        ? new Date(cierre.cerrado_en).toLocaleDateString("es-DO").toLowerCase().includes(q)
        : false);

    return coincideFiltro && coincideTexto;
  });

  const pagosDetalleEfectivo = pagosDetalle
    .filter((p) => p.metodo_pago === "efectivo")
    .reduce((s, p) => s + Number(p.monto || 0), 0);

  const pagosDetalleTarjeta = pagosDetalle
    .filter((p) => p.metodo_pago === "tarjeta")
    .reduce((s, p) => s + Number(p.monto || 0), 0);

  const pagosDetalleTransferencia = pagosDetalle
    .filter((p) => p.metodo_pago === "transferencia")
    .reduce((s, p) => s + Number(p.monto || 0), 0);

  const entradasDetalle = movimientosDetalle
    .filter((m) => m.tipo === "entrada")
    .reduce((s, m) => s + Number(m.monto || 0), 0);

  const salidasDetalle = movimientosDetalle
    .filter((m) => m.tipo === "salida")
    .reduce((s, m) => s + Number(m.monto || 0), 0);

  if (loading) {
    return (
      <>
        <PageHeader title="Caja y Cierre Diario" subtitle="Control de cobros, efectivo y cuadre del turno." />
        <div className="gx-screen-pad" style={{ padding: 32 }}>
          <div className="gx-card-mobile" style={{ ...cardStyle, padding: 24, fontFamily: "Inter, sans-serif", color: C.sub }}>
            Cargando información de caja...
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {cierreDetalle && (
        <Modal
          title={`Detalle de Cierre #${cierreDetalle.id}`}
          subtitle={
            cierreDetalle.cerrado_en
              ? `Cerrado el ${new Date(cierreDetalle.cerrado_en).toLocaleString("es-DO", { dateStyle: "medium", timeStyle: "short" })}`
              : "Cierre sin fecha final"
          }
          onClose={() => {
            if (!cargandoDetalle) {
              setCierreDetalle(null);
              setPagosDetalle([]);
              setMovimientosDetalle([]);
            }
          }}
          width={980}
        >
          {cargandoDetalle ? (
            <div style={{ padding: 30, textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>
              Cargando desglose del cierre...
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Datos principales */}
              <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                {[
                  ["APERTURA", cierreDetalle.abierto_en ? new Date(cierreDetalle.abierto_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" }) : "—"],
                  ["CIERRE", cierreDetalle.cerrado_en ? new Date(cierreDetalle.cerrado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" }) : "—"],
                  ["CAJERO DE TURNO", cierreDetalle.cajero_nombre || "No registrado"],
                  ["FONDO INICIAL", formatMoney(cierreDetalle.fondo_inicial)],
                  ["TOTAL COBRADO", formatMoney(cierreDetalle.total_cobrado)],
                ].map(([label, value]) => (
                  <div key={label} style={{ padding: 12, background: C.bg, borderRadius: 8, border: `1px solid ${C.border}` }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 700, color: C.sub }}>{label}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 800, color: C.ink, marginTop: 5 }}>{value}</div>
                  </div>
                ))}
              </div>

              {/* Cobros por método */}
              <div className="gx-card-mobile" style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 }}>
                <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 12 }}>
                  Cobros del Turno
                </div>
                <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                  {[
                    ["Efectivo", pagosDetalleEfectivo, Banknote, C.green],
                    ["Tarjeta", pagosDetalleTarjeta, CreditCard, C.red],
                    ["Transferencia", pagosDetalleTransferencia, Landmark, C.orange],
                    ["Total", pagosDetalleEfectivo + pagosDetalleTarjeta + pagosDetalleTransferencia, WalletCards, C.ink],
                  ].map(([label, value, Icon, color]) => (
                    <div key={label} style={{ padding: 12, background: C.bg, borderRadius: 8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                        <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 700, color: C.sub }}>{label}</span>
                        <Icon size={14} color={color} />
                      </div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontSize: 15, fontWeight: 800, color, marginTop: 7, whiteSpace: "nowrap" }}>
                        {formatMoney(value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista de pagos */}
              <div className="gx-card-mobile gx-table-scroll" style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: 16, overflowX: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 15, color: C.ink }}>Pagos y Abonos Incluidos</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 3 }}>
                      Cada cobro recibido entre la apertura y el cierre de esta caja.
                    </div>
                  </div>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>{pagosDetalle.length} movimientos</span>
                </div>

                {pagosDetalle.length === 0 ? (
                  <div style={{ padding: 12, background: C.bg, borderRadius: 7, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                    No hubo pagos o abonos durante este turno.
                  </div>
                ) : (
                  <div style={{ minWidth: 760 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "130px 130px 1fr 120px 120px", gap: 8, padding: 9, background: C.ink, borderRadius: 6 }}>
                      {["FECHA / HORA", "FACTURA", "CLIENTE", "MÉTODO", "MONTO"].map((h, i) => (
                        <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.white, textAlign: i === 4 ? "right" : "left" }}>{h}</span>
                      ))}
                    </div>

                    {pagosDetalle.map((pago) => {
                      const factura = pago.facturas || {};
                      const cliente = factura.clientes || {};
                      return (
                        <div key={pago.id} style={{ display: "grid", gridTemplateColumns: "130px 130px 1fr 120px 120px", gap: 8, padding: "10px 9px", borderBottom: `1px solid ${C.border}` }}>
                          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub }}>
                            {pago.creado_en ? new Date(pago.creado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" }) : "—"}
                          </span>
                          <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.red }}>
                            {factura.numero_factura || "—"}
                          </span>
                          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>
                            {cliente.nombre_completo || "Cliente no disponible"}
                          </span>
                          <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, textTransform: "capitalize" }}>
                            {pago.metodo_pago || "—"}
                          </span>
                          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.green, textAlign: "right" }}>
                            {formatMoney(pago.monto)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Movimientos manuales */}
              <div className="gx-card-mobile" style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 }}>
                <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 12 }}>
                  Entradas y Retiros de Efectivo
                </div>

                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                  <div style={{ flex: "1 1 180px", padding: 11, background: C.greenBg, borderRadius: 7 }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub }}>ENTRADAS DE EFECTIVO</div>
                    <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: C.green }}>{formatMoney(entradasDetalle)}</strong>
                  </div>
                  <div style={{ flex: "1 1 180px", padding: 11, background: C.redBg, borderRadius: 7 }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub }}>RETIROS DE EFECTIVO</div>
                    <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: C.red }}>{formatMoney(salidasDetalle)}</strong>
                  </div>
                </div>

                {movimientosDetalle.length === 0 ? (
                  <div style={{ padding: 12, background: C.bg, borderRadius: 7, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                    No hubo movimientos manuales de caja.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                    {movimientosDetalle.map((mov) => (
                      <div key={mov.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 10, background: C.bg, borderRadius: 7 }}>
                        <div>
                          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.ink }}>{mov.concepto}</div>
                          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 3 }}>
                            {new Date(mov.creado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
                          </div>
                        </div>
                        <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: mov.tipo === "entrada" ? C.green : C.red, whiteSpace: "nowrap" }}>
                          {mov.tipo === "entrada" ? "+" : "−"} {formatMoney(mov.monto)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cuadre final */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: `1px solid ${
                    Math.abs(Number(cierreDetalle.diferencia || 0)) < 0.005
                      ? "#C8E6C9"
                      : Number(cierreDetalle.diferencia || 0) < 0
                      ? "#FFCDD2"
                      : "#FFE0B2"
                  }`,
                  background:
                    Math.abs(Number(cierreDetalle.diferencia || 0)) < 0.005
                      ? C.greenBg
                      : Number(cierreDetalle.diferencia || 0) < 0
                      ? C.redBg
                      : C.orangeBg,
                }}
              >
                <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 15, color: C.ink, marginBottom: 12 }}>Cuadre Final</div>

                <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                  {[
                    ["Efectivo esperado", cierreDetalle.efectivo_esperado],
                    ["Efectivo contado", cierreDetalle.efectivo_contado],
                    ["Diferencia", cierreDetalle.diferencia],
                    ["Estado", Math.abs(Number(cierreDetalle.diferencia || 0)) < 0.005 ? "CUADRADA" : Number(cierreDetalle.diferencia || 0) < 0 ? "FALTANTE" : "SOBRANTE"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, fontWeight: 700 }}>{label}</div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink, fontWeight: 800, marginTop: 4 }}>
                        {label === "Estado" ? value : formatMoney(value)}
                      </div>
                    </div>
                  ))}
                </div>

                {cierreDetalle.observaciones && (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, fontWeight: 700 }}>OBSERVACIONES</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, marginTop: 4, whiteSpace: "pre-wrap" }}>
                      {cierreDetalle.observaciones}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}

      {mostrarConfirmarCierre && cajaActual && (
        <Modal
          title="Confirmar cierre de caja"
          subtitle="Revisa el cuadre antes de confirmar. El cierre quedará registrado."
          onClose={() => !procesando && setMostrarConfirmarCierre(false)}
          width={620}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {[
                ["Fondo inicial", fondo],
                ["Cobros en efectivo", totalEfectivo],
                ["Entradas de efectivo", entradasManuales],
                ["Salidas manuales", salidasManuales],
                ["Efectivo esperado", efectivoEsperado],
                ["Efectivo contado", contado],
              ].map(([label, value]) => (
                <div key={label} style={{ padding: 12, background: C.bg, borderRadius: 8 }}>
                  <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>{label}</div>
                  <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 15, color: C.ink, marginTop: 4 }}>
                    {formatMoney(value)}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background:
                  Math.abs(diferencia) < 0.005
                    ? C.greenBg
                    : diferencia < 0
                    ? C.redBg
                    : C.orangeBg,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>Diferencia</span>
                <strong
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: 16,
                    color:
                      Math.abs(diferencia) < 0.005
                        ? C.green
                        : diferencia < 0
                        ? C.red
                        : C.orange,
                  }}
                >
                  {formatMoney(diferencia)}
                </strong>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setMostrarConfirmarCierre(false)}
                disabled={procesando}
                style={{
                  padding: "10px 16px",
                  border: `1px solid ${C.border}`,
                  background: C.bg,
                  borderRadius: 7,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                CANCELAR
              </button>

              <button
                onClick={cerrarCaja}
                disabled={procesando}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "10px 18px",
                  border: "none",
                  background: C.red,
                  color: C.white,
                  borderRadius: 7,
                  cursor: procesando ? "default" : "pointer",
                  opacity: procesando ? 0.65 : 1,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 11,
                }}
              >
                <LockKeyhole size={14} />
                {procesando ? "CERRANDO..." : "CONFIRMAR CIERRE"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <PageHeader
        title="Caja y Cierre Diario"
        subtitle="Controla el fondo inicial, cobros recibidos, movimientos y cuadre de efectivo."
        right={
          cajaActual ? (
            <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 11px", background: C.greenBg, borderRadius: 7 }}>
              <UnlockKeyhole size={14} color={C.green} />
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.green }}>
                CAJA ABIERTA • {cajaActual.cajero_nombre || CURRENT_OPERATOR.nombre} • {new Date(cajaActual.abierto_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
              </span>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 11px", background: C.redBg, borderRadius: 7 }}>
              <LockKeyhole size={14} color={C.red} />
              <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.red }}>
                CAJA CERRADA
              </span>
            </div>
          )
        }
      />

      <div className="gx-screen-pad" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 20 }}>
        {mensajeCaja && (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: mensajeCaja.tipo === "exito" ? C.greenBg : C.redBg,
              border: `1px solid ${mensajeCaja.tipo === "exito" ? "#C8E6C9" : "#FFCDD2"}`,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: 12,
                color: mensajeCaja.tipo === "exito" ? C.green : C.red,
              }}
            >
              {mensajeCaja.texto}
            </span>
          </div>
        )}

        {!cajaActual ? (
          <div
            className="gx-card-mobile"
            style={{
              ...cardStyle,
              width: "100%",
              maxWidth: 620,
              margin: "0 auto",
              padding: 26,
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 46, height: 46, borderRadius: 10, background: C.greenBg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Banknote size={23} color={C.green} />
              </div>
              <div>
                <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 20, color: C.ink }}>Abrir Caja</div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 3 }}>
                  Registra el fondo disponible para iniciar el turno.
                </div>
              </div>
            </div>

            <div>
              <label style={labelStyle()}>Fondo inicial en efectivo (RD$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={fondoInicial}
                onChange={(e) => setFondoInicial(e.target.value)}
                placeholder="Ej: 2000"
                style={inputStyle()}
              />
            </div>

            <button
              onClick={abrirCaja}
              disabled={procesando}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: 12,
                background: C.green,
                border: "none",
                borderRadius: 8,
                color: C.white,
                cursor: procesando ? "default" : "pointer",
                opacity: procesando ? 0.65 : 1,
                fontFamily: "Inter, sans-serif",
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              <UnlockKeyhole size={15} />
              {procesando ? "ABRIENDO..." : "ABRIR CAJA"}
            </button>
          </div>
        ) : (
          <>
            <div
              className="gx-card-mobile"
              style={{
                ...cardStyle,
                padding: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 700, color: C.sub, textTransform: "uppercase" }}>
                  Cajero de turno
                </div>
                <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 16, color: C.ink, marginTop: 3 }}>
                  {cajaActual.cajero_nombre || CURRENT_OPERATOR.nombre}
                </div>
              </div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                Apertura: {new Date(cajaActual.abierto_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
              </div>
            </div>

            {/* Resumen del turno */}
            <div className="gx-dashboard-metrics" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              {[
                { label: "FONDO INICIAL", value: fondo, icon: Banknote, sub: "inicio del turno" },
                { label: "EFECTIVO", value: totalEfectivo, icon: Banknote, sub: "pagos y abonos" },
                { label: "TARJETA", value: totalTarjeta, icon: CreditCard, sub: "pagos y abonos" },
                { label: "TRANSFERENCIA", value: totalTransferencia, icon: Landmark, sub: "pagos y abonos" },
                { label: "TOTAL COBRADO", value: totalCobrado, icon: WalletCards, sub: `${pagosTurno.length} movimiento${pagosTurno.length === 1 ? "" : "s"}` },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} style={{ ...cardStyle, flex: "1 1 190px", padding: 18 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub }}>{item.label}</span>
                      <Icon size={16} color={C.red} />
                    </div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 20, color: C.ink, marginTop: 10, whiteSpace: "nowrap" }}>
                      {formatMoney(item.value)}
                    </div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub, marginTop: 5 }}>{item.sub}</div>
                  </div>
                );
              })}
            </div>

            <div className="gx-responsive-wrap" style={{ display: "flex", gap: 20, flexWrap: "wrap", padding: 0 }}>
              {/* Movimientos manuales */}
              <div className="gx-wide-column gx-card-mobile" style={{ ...cardStyle, flex: "1.3 1 470px", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 17, color: C.ink }}>Entradas y Retiros de Efectivo</div>
                  <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 3 }}>
                    Registra efectivo agregado a la caja o dinero retirado físicamente durante el turno.
                  </div>
                </div>

                <div className="gx-mobile-button-row" style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => setTipoMovimiento("entrada")}
                    style={{
                      flex: 1,
                      padding: "9px 12px",
                      borderRadius: 7,
                      border: tipoMovimiento === "entrada" ? `1px solid ${C.green}` : `1px solid ${C.border}`,
                      background: tipoMovimiento === "entrada" ? C.greenBg : C.bg,
                      color: tipoMovimiento === "entrada" ? C.green : C.ink,
                      cursor: "pointer",
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                  >
                    + ENTRADA DE EFECTIVO
                  </button>

                  <button
                    onClick={() => setTipoMovimiento("salida")}
                    style={{
                      flex: 1,
                      padding: "9px 12px",
                      borderRadius: 7,
                      border: tipoMovimiento === "salida" ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                      background: tipoMovimiento === "salida" ? C.redBg : C.bg,
                      color: tipoMovimiento === "salida" ? C.red : C.ink,
                      cursor: "pointer",
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                  >
                    − RETIRO DE EFECTIVO
                  </button>
                </div>

                <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 10 }}>
                  <div>
                    <label style={labelStyle()}>Monto (RD$)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={montoMovimiento}
                      onChange={(e) => setMontoMovimiento(e.target.value)}
                      placeholder="0.00"
                      style={inputStyle()}
                    />
                  </div>
                  <div>
                    <label style={labelStyle()}>Concepto</label>
                    <input
                      value={conceptoMovimiento}
                      onChange={(e) => setConceptoMovimiento(e.target.value)}
                      placeholder={tipoMovimiento === "entrada" ? "Ej: efectivo adicional para cambio" : "Ej: retiro del administrador, depósito bancario, gasto del taller..."}
                      style={inputStyle()}
                    />
                  </div>
                </div>

                <button
                  onClick={registrarMovimientoCaja}
                  disabled={procesando}
                  style={{
                    alignSelf: "flex-start",
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "9px 14px",
                    background: C.ink,
                    border: "none",
                    borderRadius: 7,
                    color: C.white,
                    cursor: procesando ? "default" : "pointer",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 10,
                  }}
                >
                  {tipoMovimiento === "entrada" ? <Plus size={14} /> : <MinusCircle size={14} />}
                  REGISTRAR MOVIMIENTO
                </button>

                <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>Movimientos del turno</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>{movimientosCaja.length} registros</span>
                  </div>

                  {movimientosCaja.length === 0 ? (
                    <div style={{ padding: 12, background: C.bg, borderRadius: 7, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                      No hay entradas ni retiros de efectivo registrados.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 230, overflowY: "auto" }}>
                      {movimientosCaja.map((m) => (
                        <div key={m.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: 10, background: C.bg, borderRadius: 7 }}>
                          <div>
                            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.ink }}>{m.concepto}</div>
                            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 3 }}>
                              {new Date(m.creado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
                            </div>
                          </div>
                          <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: m.tipo === "entrada" ? C.green : C.red, whiteSpace: "nowrap" }}>
                            {m.tipo === "entrada" ? "+" : "−"} {formatMoney(m.monto)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Cuadre */}
              <div className="gx-side-column gx-card-mobile" style={{ ...cardStyle, flex: "1 1 350px", maxWidth: 420, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 17, color: C.ink }}>Cuadre de Efectivo</div>
                  <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub, marginTop: 3 }}>
                    El sistema calcula cuánto efectivo debería haber físicamente.
                  </div>
                </div>

                {[
                  ["Fondo inicial", fondo, C.ink],
                  ["Cobros en efectivo", totalEfectivo, C.green],
                  ["Entradas de efectivo", entradasManuales, C.green],
                  ["Retiros de efectivo", -salidasManuales, C.red],
                ].map(([label, value, color]) => (
                  <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>{label}</span>
                    <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color }}>{formatMoney(value)}</strong>
                  </div>
                ))}

                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 12, color: C.ink }}>EFECTIVO ESPERADO</span>
                  <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 16, color: C.ink }}>{formatMoney(efectivoEsperado)}</strong>
                </div>

                <div>
                  <label style={labelStyle()}>Efectivo contado físicamente (RD$) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={efectivoContado}
                    onChange={(e) => setEfectivoContado(e.target.value)}
                    placeholder="Cuenta la caja e introduce el total"
                    style={inputStyle()}
                  />
                </div>

                {estadoDiferencia && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      background:
                        estadoDiferencia === "cuadrada"
                          ? C.greenBg
                          : estadoDiferencia === "faltante"
                          ? C.redBg
                          : C.orangeBg,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}>
                        {estadoDiferencia === "cuadrada" ? "Caja cuadrada" : estadoDiferencia === "faltante" ? "Faltante" : "Sobrante"}
                      </span>
                      <strong
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontSize: 13,
                          color:
                            estadoDiferencia === "cuadrada"
                              ? C.green
                              : estadoDiferencia === "faltante"
                              ? C.red
                              : C.orange,
                        }}
                      >
                        {formatMoney(diferencia)}
                      </strong>
                    </div>
                  </div>
                )}

                <div>
                  <label style={labelStyle()}>Observaciones del cierre</label>
                  <textarea
                    rows={3}
                    value={observacionesCierre}
                    onChange={(e) => setObservacionesCierre(e.target.value)}
                    placeholder="Ej: Todo cuadró correctamente / faltante justificado..."
                    style={{ ...inputStyle(), resize: "vertical" }}
                  />
                </div>

                <button
                  onClick={solicitarCierre}
                  disabled={procesando}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    padding: 12,
                    background: C.red,
                    border: "none",
                    borderRadius: 8,
                    color: C.white,
                    cursor: procesando ? "default" : "pointer",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 800,
                    fontSize: 11,
                  }}
                >
                  <LockKeyhole size={15} />
                  CERRAR CAJA
                </button>
              </div>
            </div>
          </>
        )}

        {/* Historial */}
        <div className="gx-card-mobile gx-table-scroll" style={{ ...cardStyle, padding: 20, overflowX: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-end", marginBottom: 14, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontFamily: "Gabarito, sans-serif", fontWeight: 800, fontSize: 16, color: C.ink }}>Historial de Cierres</div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub, marginTop: 3 }}>
                El administrador puede abrir cualquier cierre y revisar su desglose completo.
              </div>
            </div>

            <button
              onClick={cargarCaja}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", border: `1px solid ${C.border}`, background: C.bg, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9 }}
            >
              <RefreshCw size={12} /> ACTUALIZAR
            </button>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <div style={{ flex: "1 1 260px", display: "flex", alignItems: "center", gap: 7, padding: 9, background: C.bg, borderRadius: 7 }}>
              <Search size={13} color={C.sub} />
              <input
                value={busquedaCierre}
                onChange={(e) => setBusquedaCierre(e.target.value)}
                placeholder="Buscar por fecha, cajero, # de cierre u observación..."
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}
              />
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {[
                ["todos", "Todos"],
                ["cuadrados", "Cuadrados"],
                ["diferencias", "Con diferencia"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFiltroCierres(value)}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 7,
                    border: filtroCierres === value ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                    background: filtroCierres === value ? C.red : C.bg,
                    color: filtroCierres === value ? C.white : C.ink,
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 700,
                    fontSize: 9,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {cierresFiltrados.length === 0 ? (
            <div style={{ padding: 14, background: C.bg, borderRadius: 7, fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
              Todavía no hay cierres registrados.
            </div>
          ) : (
            <div style={{ minWidth: 900 }}>
              <div style={{ display: "grid", gridTemplateColumns: "145px 150px 105px 105px 105px 115px 115px 115px 80px", gap: 8, padding: 10, background: C.ink, borderRadius: 6 }}>
                {["CIERRE", "CAJERO", "EFECTIVO", "TARJETA", "TRANSFER.", "COBRADO", "CONTADO", "DIFERENCIA", "VER"].map((h) => (
                  <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.white }}>{h}</span>
                ))}
              </div>

              {cierresFiltrados.map((cierre) => (
                <div key={cierre.id} style={{ display: "grid", gridTemplateColumns: "145px 150px 105px 105px 105px 115px 115px 115px 80px", gap: 8, padding: "11px 10px", borderBottom: `1px solid ${C.border}`, alignItems: "center" }}>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                    {cierre.cerrado_en ? new Date(cierre.cerrado_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" }) : "—"}
                  </span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.ink }}>
                    {cierre.cajero_nombre || "No registrado"}
                  </span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(cierre.total_efectivo)}</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(cierre.total_tarjeta)}</span>
                  <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(cierre.total_transferencia)}</span>
                  <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(cierre.total_cobrado)}</strong>
                  <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{formatMoney(cierre.efectivo_contado)}</strong>
                  <strong
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: 10,
                      color:
                        Math.abs(Number(cierre.diferencia || 0)) < 0.005
                          ? C.green
                          : Number(cierre.diferencia || 0) < 0
                          ? C.red
                          : C.orange,
                    }}
                  >
                    {formatMoney(cierre.diferencia)}
                  </strong>

                  <button
                    onClick={() => abrirDetalleCierre(cierre)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      padding: "6px 7px",
                      border: `1px solid ${C.border}`,
                      background: C.bg,
                      borderRadius: 6,
                      cursor: "pointer",
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: 8,
                      color: C.ink,
                    }}
                    title="Ver desglose completo"
                  >
                    <Eye size={11} /> VER
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------
   PANTALLA 5: REPORTES
--------------------------------------------------------- */
function ReportesScreen() {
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
export default function GomaExpressApp() {
  const [active, setActive] = useState("dashboard");

  const screens = {
    dashboard: <DashboardScreen setActive={setActive} />,
    facturacion: <FacturacionScreen />,
    facturas: <FacturasScreen />,
    caja: <CajaScreen />,
    inventario: <InventarioScreen />,
    clientes: <ClientesScreen />,
    reportes: <ReportesScreen />,
  };

  return (
    <div className="gx-app" style={{ display: "flex", minHeight: "100vh", background: C.bg, fontFamily: "Inter, sans-serif" }}>
      <ResponsiveStyles />
      <Sidebar active={active} setActive={setActive} />
      <div className="gx-main" style={{ flex: 1, minWidth: 0, overflowX: "auto" }}>{screens[active]}</div>
    </div>
  );
}
