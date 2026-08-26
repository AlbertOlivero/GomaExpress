import { useState, useEffect } from "react";
import { Search, Eye, FileText, Plus, RefreshCw, WalletCards, Banknote, CreditCard, Landmark, LockKeyhole, UnlockKeyhole, MinusCircle } from "lucide-react";
import { supabase } from "../supabaseClient";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";

function formatMoney(value) {
  return `RD$ ${Number(value || 0).toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function CajaScreen({ perfil }) {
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


  async function generarPdfCierre(cierre, pagosYaCargados = null, movimientosYaCargados = null) {
    if (!cierre) return;

    let pagos = pagosYaCargados;
    let movimientos = movimientosYaCargados;

    if (!pagos || !movimientos) {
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

      if (pagosRes.error || movimientosRes.error) {
        setMensajeCaja({
          tipo: "error",
          texto:
            "No se pudo preparar el PDF del cierre: " +
            (pagosRes.error?.message || movimientosRes.error?.message || "Error desconocido."),
        });
        return;
      }

      pagos = pagosRes.data || [];
      movimientos = movimientosRes.data || [];
    }

    const efectivo = pagos
      .filter((p) => p.metodo_pago === "efectivo")
      .reduce((s, p) => s + Number(p.monto || 0), 0);

    const tarjeta = pagos
      .filter((p) => p.metodo_pago === "tarjeta")
      .reduce((s, p) => s + Number(p.monto || 0), 0);

    const transferencia = pagos
      .filter((p) => p.metodo_pago === "transferencia")
      .reduce((s, p) => s + Number(p.monto || 0), 0);

    const entradas = movimientos
      .filter((m) => m.tipo === "entrada")
      .reduce((s, m) => s + Number(m.monto || 0), 0);

    const salidas = movimientos
      .filter((m) => m.tipo === "salida")
      .reduce((s, m) => s + Number(m.monto || 0), 0);

    const escapar = (valor) =>
      String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const fechaApertura = cierre.abierto_en
      ? new Date(cierre.abierto_en).toLocaleString("es-DO", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";

    const fechaCierre = cierre.cerrado_en
      ? new Date(cierre.cerrado_en).toLocaleString("es-DO", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";

    const pagosRows = pagos.length
      ? pagos
          .map((p) => {
            const factura = p.facturas;
            const cliente = factura?.clientes;
            return `
              <tr>
                <td>${escapar(
                  p.creado_en
                    ? new Date(p.creado_en).toLocaleString("es-DO", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : "—"
                )}</td>
                <td>${escapar(factura?.numero_factura || "—")}</td>
                <td>${escapar(cliente?.nombre_completo || "Cliente no registrado")}</td>
                <td>${escapar(
                  p.metodo_pago === "efectivo"
                    ? "Efectivo"
                    : p.metodo_pago === "tarjeta"
                    ? "Tarjeta"
                    : p.metodo_pago === "transferencia"
                    ? "Transferencia"
                    : p.metodo_pago || "—"
                )}</td>
                <td class="num">${escapar(formatMoney(p.monto))}</td>
              </tr>
            `;
          })
          .join("")
      : `<tr><td colspan="5" class="empty">No hubo cobros registrados en este turno.</td></tr>`;

    const movimientosRows = movimientos.length
      ? movimientos
          .map(
            (m) => `
              <tr>
                <td>${escapar(
                  m.creado_en
                    ? new Date(m.creado_en).toLocaleString("es-DO", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : "—"
                )}</td>
                <td>${escapar(m.tipo === "entrada" ? "Entrada" : "Salida")}</td>
                <td>${escapar(m.concepto || m.descripcion || m.nota || "—")}</td>
                <td class="num">${escapar(formatMoney(m.monto))}</td>
              </tr>
            `
          )
          .join("")
      : `<tr><td colspan="4" class="empty">No hubo entradas ni salidas manuales.</td></tr>`;

    const html = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Cierre #${escapar(cierre.id)} - GomaExpress</title>
          <style>
            @page { size: A4; margin: 14mm; }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              font-family: Arial, Helvetica, sans-serif;
              color: #171717;
              font-size: 11px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              gap: 20px;
              padding-bottom: 14px;
              border-bottom: 2px solid #171717;
              margin-bottom: 16px;
            }
            .brand { font-size: 24px; font-weight: 900; }
            .brand-sub { color: #d92f2f; font-weight: 800; font-size: 10px; }
            .title { text-align: right; }
            .title strong { display: block; font-size: 18px; }
            .grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 10px;
              margin-bottom: 16px;
            }
            .card {
              border: 1px solid #dedede;
              border-radius: 8px;
              padding: 10px;
              background: #fafafa;
            }
            .label {
              color: #666;
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
            }
            .value {
              font-size: 12px;
              font-weight: 800;
              margin-top: 4px;
            }
            h2 {
              font-size: 14px;
              margin: 18px 0 8px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 14px;
            }
            th {
              background: #171717;
              color: white;
              text-align: left;
              font-size: 9px;
              padding: 8px;
            }
            td {
              padding: 8px;
              border-bottom: 1px solid #e7e7e7;
              vertical-align: top;
            }
            .num { text-align: right; font-weight: 700; }
            .empty { text-align: center; color: #777; padding: 14px; }
            .totals {
              margin-left: auto;
              width: 320px;
              margin-top: 8px;
            }
            .totals-row {
              display: flex;
              justify-content: space-between;
              border-bottom: 1px solid #e5e5e5;
              padding: 6px 0;
            }
            .totals-row.total {
              font-size: 13px;
              font-weight: 900;
              border-top: 2px solid #171717;
              border-bottom: 0;
              padding-top: 9px;
            }
            .diff-ok { color: #198754; }
            .diff-bad { color: #d92f2f; }
            .notes {
              white-space: pre-wrap;
              border: 1px solid #dedede;
              border-radius: 8px;
              background: #fafafa;
              padding: 10px;
              min-height: 42px;
            }
            .footer {
              margin-top: 22px;
              padding-top: 10px;
              border-top: 1px solid #ddd;
              color: #777;
              text-align: center;
              font-size: 9px;
            }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">GOMAEXPRESS</div>
              <div class="brand-sub">EXPRESS SERVICE</div>
            </div>
            <div class="title">
              <strong>CIERRE DE CAJA #${escapar(cierre.id)}</strong>
              <div>${escapar(fechaCierre)}</div>
            </div>
          </div>

          <div class="grid">
            <div class="card">
              <div class="label">Cajero</div>
              <div class="value">${escapar(cierre.cajero_nombre || "No registrado")}</div>
            </div>
            <div class="card">
              <div class="label">Apertura</div>
              <div class="value">${escapar(fechaApertura)}</div>
            </div>
            <div class="card">
              <div class="label">Cierre</div>
              <div class="value">${escapar(fechaCierre)}</div>
            </div>
            <div class="card">
              <div class="label">Fondo inicial</div>
              <div class="value">${escapar(formatMoney(cierre.fondo_inicial))}</div>
            </div>
            <div class="card">
              <div class="label">Efectivo contado</div>
              <div class="value">${escapar(formatMoney(cierre.efectivo_contado))}</div>
            </div>
            <div class="card">
              <div class="label">Diferencia</div>
              <div class="value">${escapar(formatMoney(cierre.diferencia))}</div>
            </div>
          </div>

          <h2>Resumen del turno</h2>
          <div class="totals">
            <div class="totals-row"><span>Efectivo cobrado</span><strong>${escapar(formatMoney(efectivo))}</strong></div>
            <div class="totals-row"><span>Tarjeta</span><strong>${escapar(formatMoney(tarjeta))}</strong></div>
            <div class="totals-row"><span>Transferencia</span><strong>${escapar(formatMoney(transferencia))}</strong></div>
            <div class="totals-row"><span>Entradas de efectivo</span><strong>${escapar(formatMoney(entradas))}</strong></div>
            <div class="totals-row"><span>Retiros de efectivo</span><strong>${escapar(formatMoney(salidas))}</strong></div>
            <div class="totals-row"><span>Efectivo esperado</span><strong>${escapar(formatMoney(cierre.efectivo_esperado))}</strong></div>
            <div class="totals-row total"><span>Total cobrado</span><strong>${escapar(formatMoney(cierre.total_cobrado))}</strong></div>
          </div>

          <h2>Cobros registrados</h2>
          <table>
            <thead>
              <tr>
                <th>FECHA / HORA</th>
                <th>FACTURA</th>
                <th>CLIENTE</th>
                <th>MÉTODO</th>
                <th style="text-align:right">MONTO</th>
              </tr>
            </thead>
            <tbody>${pagosRows}</tbody>
          </table>

          <h2>Movimientos de caja</h2>
          <table>
            <thead>
              <tr>
                <th>FECHA / HORA</th>
                <th>TIPO</th>
                <th>CONCEPTO</th>
                <th style="text-align:right">MONTO</th>
              </tr>
            </thead>
            <tbody>${movimientosRows}</tbody>
          </table>

          <h2>Observaciones del cierre</h2>
          <div class="notes">${escapar(cierre.observaciones || "Sin observaciones.")}</div>

          <div class="footer">
            Documento generado desde GomaExpress.
          </div>

          <script>
            window.addEventListener("load", () => {
              setTimeout(() => window.print(), 250);
            });
          </script>
        </body>
      </html>
    `;

    const ventana = window.open("", "_blank", "width=1000,height=800");

    if (!ventana) {
      setMensajeCaja({
        tipo: "error",
        texto: "El navegador bloqueó la ventana del PDF. Permite ventanas emergentes para GomaExpress e inténtalo nuevamente.",
      });
      return;
    }

    ventana.document.open();
    ventana.document.write(html);
    ventana.document.close();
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
        cajero_nombre: perfil?.nombre || "Usuario",
        empleado_apertura_id: perfil?.id || null,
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
        empleado_cierre_id: perfil?.id || null,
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
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={() => generarPdfCierre(cierreDetalle, pagosDetalle, movimientosDetalle)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 11px",
                    border: `1px solid ${C.red}`,
                    background: C.white,
                    color: C.red,
                    borderRadius: 7,
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 800,
                    fontSize: 9,
                  }}
                  title="Generar PDF del cierre"
                >
                  <FileText size={13} /> PDF
                </button>
              </div>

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
                className="gx-caja-cancel"
                onClick={() => setMostrarConfirmarCierre(false)}
                disabled={procesando}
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
                CAJA ABIERTA • {cajaActual.cajero_nombre || perfil?.nombre || "Usuario"} • {new Date(cajaActual.abierto_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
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
                  {cajaActual.cajero_nombre || perfil?.nombre || "Usuario"}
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
              className="gx-history-refresh-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 11px",
                border: `1px solid ${C.border}`,
                background: C.white,
                color: C.ink,
                borderRadius: 7,
                cursor: "pointer",
                fontFamily: "Inter, sans-serif",
                fontWeight: 800,
                fontSize: 9,
                boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
              }}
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
              <div style={{ display: "grid", gridTemplateColumns: "145px 150px 105px 105px 105px 115px 115px 115px 135px", gap: 8, padding: 10, background: C.ink, borderRadius: 6 }}>
                {["CIERRE", "CAJERO", "EFECTIVO", "TARJETA", "TRANSFER.", "COBRADO", "CONTADO", "DIFERENCIA", "ACCIONES"].map((h) => (
                  <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.white }}>{h}</span>
                ))}
              </div>

              {cierresFiltrados.map((cierre) => (
                <div key={cierre.id} style={{ display: "grid", gridTemplateColumns: "145px 150px 105px 105px 105px 115px 115px 115px 135px", gap: 8, padding: "11px 10px", borderBottom: `1px solid ${C.border}`, alignItems: "center" }}>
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

                  <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                    <button
                      onClick={() => abrirDetalleCierre(cierre)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        padding: "6px 7px",
                        border: `1px solid ${C.border}`,
                        background: C.white,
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

                    <button
                      onClick={() => generarPdfCierre(cierre)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                        padding: "6px 7px",
                        border: `1px solid ${C.red}`,
                        background: C.white,
                        borderRadius: 6,
                        cursor: "pointer",
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 800,
                        fontSize: 8,
                        color: C.red,
                      }}
                      title="Generar PDF del cierre"
                    >
                      <FileText size={11} /> PDF
                    </button>
                  </div>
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
