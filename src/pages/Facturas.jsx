import { useState, useEffect } from "react";
import { Search, Eye, Printer, Share2, X, RefreshCw, Trash2, AlertCircle } from "lucide-react";
import { supabase } from "../supabaseClient";
import { formatMoney } from "../utils/formatters";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";
import FacturaModal from "../components/factura/FacturaModal";
import {
  facturaCliente,
  facturaVehiculo,
  imprimirComprobante,
  compartirComprobante,
} from "../components/factura/facturaUtils";

export default function FacturasScreen({ perfil, onRehacerFactura }) {
  const esAdmin = perfil?.rol === "administrador";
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
        factura_origen_id,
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
          servicio_id,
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
    if (!esAdmin) {
      setMensajeFacturas({
        tipo: "error",
        texto: "Solo un administrador puede anular facturas.",
      });
      return;
    }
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

  const facturasOrigenYaRehechas = new Set(
    facturas
      .map((f) => f.factura_origen_id)
      .filter((id) => id != null)
  );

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
                      {esAdmin && f.estado === "anulada" && (
                        facturasOrigenYaRehechas.has(f.id) ? (
                          <span
                            title="Esta factura anulada ya fue rehecha"
                            style={{
                              border: `1px solid ${C.green}`,
                              background: C.greenBg,
                              color: C.green,
                              borderRadius: 6,
                              padding: "7px 9px",
                              fontFamily: "Inter, sans-serif",
                              fontWeight: 800,
                              fontSize: 9,
                              whiteSpace: "nowrap",
                            }}
                          >
                            REHECHA
                          </span>
                        ) : (
                          <button
                            onClick={() => onRehacerFactura?.(f)}
                            title="Rehacer factura anulada una sola vez"
                            style={{
                              border: `1px solid ${C.orange}`,
                              background: C.orangeBg,
                              color: C.orange,
                              borderRadius: 6,
                              padding: "7px 9px",
                              cursor: "pointer",
                              fontFamily: "Inter, sans-serif",
                              fontWeight: 800,
                              fontSize: 9,
                            }}
                          >
                            REHACER
                          </button>
                        )
                      )}
                      {esAdmin && f.estado !== "anulada" && (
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
