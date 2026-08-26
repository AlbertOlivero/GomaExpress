import { formatMoney, escapeHtml } from "../../utils/formatters";
import { BUSINESS_INFO } from "../../config/business";

export function facturaCliente(factura) {
  return factura?.clientes || factura?.cliente || {};
}

export function facturaVehiculo(factura) {
  return factura?.vehiculos || factura?.vehiculo || {};
}

export function compartirComprobante(factura) {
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

export function imprimirComprobante(factura) {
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

export function facturaItems(factura) {
  return Array.isArray(factura?.factura_items) ? factura.factura_items : [];
}

export function nombreProductoItem(item) {
  return item?.productos?.nombre || item?.descripcion_servicio || item?.nombre || "Producto / servicio";
}

export function codigoProductoItem(item) {
  return item?.productos?.codigo_sku || item?.codigo_sku || (item?.producto_id ? `PRD-${String(item.producto_id).padStart(4, "0")}` : "SERVICIO");
}

export function fechaFactura(factura) {
  if (!factura?.creado_en) return "—";
  return new Date(factura.creado_en).toLocaleString("es-DO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
