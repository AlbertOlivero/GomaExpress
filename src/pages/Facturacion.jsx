import { useState, useEffect } from "react";

import { formatMoney } from "../utils/formatters";
import { Search, Car, Bike, X, Save, AlertCircle, UserRoundPlus } from "lucide-react";import { supabase } from "../supabaseClient";
import Modal from "../components/common/Modal";
import FormField from "../components/common/FormField";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";
import { validateValue } from "../utils/validators";
import {
  CATEGORIAS_VEHICULO,
  categoriasParaTipo,
  labelCategoriaVehiculo,
  categoriaDefaultParaTipo,
  labelAplicaCategoria,
} from "../utils/vehicleCategories";
import FacturaModal from "../components/factura/FacturaModal";
import FacturaComprobante from "../components/factura/FacturaComprobante";


const ITBIS_RATE = 0.18;


export default function FacturacionScreen({ perfil, facturaRehacer, onFacturaRehacerAplicada }) {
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
  const [servicios, setServicios] = useState([]);
  const [tarifasServicios, setTarifasServicios] = useState([]);
  const [busquedaProducto, setBusquedaProducto] = useState("");
  const [buscadorProductoActivo, setBuscadorProductoActivo] = useState(false);
  const [filtroCatalogo, setFiltroCatalogo] = useState("todos");
  const [items, setItems] = useState([]); // {producto_id, nombre, cantidad, precio_unitario}

  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [notasFactura, setNotasFactura] = useState("");
  const [facturaGenerada, setFacturaGenerada] = useState(null);
  const [cajaAbierta, setCajaAbierta] = useState(null);
  const [verificandoCaja, setVerificandoCaja] = useState(true);
  const [catalogosCargados, setCatalogosCargados] = useState(false);
  const [rehacerAplicadoId, setRehacerAplicadoId] = useState(null);
  const [facturaOrigenId, setFacturaOrigenId] = useState(null);
  const [vehiculoRehacerId, setVehiculoRehacerId] = useState(null);

  const [mostrarNuevoCliente, setMostrarNuevoCliente] = useState(false);
  const [guardandoCliente, setGuardandoCliente] = useState(false);
  const [clienteForm, setClienteForm] = useState({
    nombre_completo: "",
    cedula_rnc: "",
    telefono: "",
    tipo_vehiculo: "carro",
    categoria_vehiculo: "automovil",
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
      categoria_vehiculo: categoriaDefaultParaTipo(vehicleType),
      marca: "",
      modelo: "",
      placa: "",
    });
  }

  async function guardarNuevoCliente() {
    const errores = [];
    const nombreError = validateValue(clienteForm.nombre_completo, { required: true, validation: "nombre" });
    const telefonoError = validateValue(clienteForm.telefono, { required: true, validation: "telefono" });
    const cedulaError = validateValue(clienteForm.cedula_rnc, { validation: "cedula" });
    const marcaError = validateValue(clienteForm.marca, { required: true, validation: "nombre" });
    const modeloError = validateValue(clienteForm.modelo, { required: true });
    const placaError = validateValue(clienteForm.placa, { validation: "placa" });

    if (nombreError) errores.push("Nombre completo");
    if (telefonoError) errores.push("Teléfono");
    if (cedulaError) errores.push("Cédula");
    if (marcaError) errores.push("Marca");
    if (modeloError) errores.push("Modelo");
    if (placaError) errores.push("Placa");

    if (errores.length) {
      setMensaje({
        tipo: "error",
        texto: `Revisa los campos marcados en rojo: ${errores.join(", ")}.`,
      });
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
        categoria: clienteForm.categoria_vehiculo,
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


  async function consultarCajaAbierta() {
    setVerificandoCaja(true);
    const { data, error } = await supabase
      .from("cierres_caja")
      .select("id, estado, cajero_nombre, empleado_apertura_id, abierto_en")
      .eq("estado", "abierta")
      .order("abierto_en", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      setCajaAbierta(null);
      setVerificandoCaja(false);
      return { abierta: false, error };
    }

    setCajaAbierta(data || null);
    setVerificandoCaja(false);
    return { abierta: Boolean(data), data };
  }

  useEffect(() => {
    consultarCajaAbierta();
  }, []);

  useEffect(() => {
    async function cargar() {
      const { data: c } = await supabase.from("clientes").select("*").order("nombre_completo");
      setClientes(c || []);
      const { data: p } = await supabase.from("productos").select("*").order("nombre");
      setProductos(p || []);

      const { data: s, error: errorServicios } = await supabase
        .from("servicios")
        .select("*")
        .eq("activo", true)
        .order("nombre");

      if (errorServicios) {
        console.error("ERROR SERVICIOS:", errorServicios);
        setServicios([]);
      } else {
        setServicios(s || []);
      }

      const { data: tarifas, error: errorTarifas } = await supabase
        .from("servicio_precios")
        .select("*");

      if (errorTarifas) {
        console.error("ERROR TARIFAS SERVICIOS:", errorTarifas);
        setTarifasServicios([]);
      } else {
        setTarifasServicios(tarifas || []);
      }

      setCatalogosCargados(true);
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

  useEffect(() => {
    if (!vehiculoRehacerId || vehiculos.length === 0) return;
    const original = vehiculos.find((v) => v.id === vehiculoRehacerId);
    if (original) {
      setVehiculoId(original.id);
      if (original.tipo) setVehicleType(original.tipo);
    }
    setVehiculoRehacerId(null);
  }, [vehiculos, vehiculoRehacerId]);

  useEffect(() => {
    if (!facturaRehacer || !catalogosCargados || rehacerAplicadoId === facturaRehacer.id) return;

    let cancelado = false;

    async function prepararFacturaRehecha() {
      // Refrescamos inventario directamente desde Supabase.
      // Al anular una factura, anular_factura() devuelve sus productos al stock;
      // por eso aquí necesitamos los valores ACTUALES y no una copia anterior.
      const { data: productosActualizados, error: errorProductos } = await supabase
        .from("productos")
        .select("*")
        .order("nombre");

      if (cancelado) return;

      const inventarioActual = errorProductos
        ? productos
        : (productosActualizados || []);

      if (!errorProductos) {
        setProductos(inventarioActual);
      }

      const productosSinStock = [];

      const reconstruidos = (facturaRehacer.factura_items || [])
        .map((fi) => {
          if (fi.producto_id) {
            const p = inventarioActual.find((x) => x.id === fi.producto_id);
            const cantidadOriginal = Number(fi.cantidad || 1);
            const stockActual = p ? Number(p.stock_actual || 0) : 0;

            // Solo añadimos automáticamente productos que EXISTEN y tienen
            // stock suficiente. Si no, quedan disponibles para corregir
            // manualmente desde el catálogo.
            if (!p || stockActual < cantidadOriginal) {
              productosSinStock.push(
                p?.nombre ||
                  fi.productos?.nombre ||
                  fi.descripcion_servicio ||
                  `Producto #${fi.producto_id}`
              );
              return null;
            }

            return {
              item_key: `producto-${fi.producto_id}`,
              tipo_item: "producto",
              producto_id: fi.producto_id,
              servicio_id: null,
              codigo_sku:
                p.codigo_sku ||
                fi.productos?.codigo_sku ||
                `PRD-${String(fi.producto_id).padStart(4, "0")}`,
              nombre:
                p.nombre ||
                fi.productos?.nombre ||
                fi.descripcion_servicio ||
                "Producto",
              cantidad: cantidadOriginal,
              precio_unitario: Number(fi.precio_unitario || p.precio_venta || 0),
              stock_disponible: stockActual,
              aplica_a: p.aplica_a || "todos",
            };
          }

          const s = servicios.find((x) => x.id === fi.servicio_id);
          return {
            item_key: `servicio-${fi.servicio_id || fi.id}`,
            tipo_item: "servicio",
            producto_id: null,
            servicio_id: fi.servicio_id || s?.id || null,
            codigo_sku: s?.codigo || `SRV-${fi.servicio_id || fi.id}`,
            nombre: s?.nombre || fi.descripcion_servicio || "Servicio",
            cantidad: Number(fi.cantidad || 1),
            precio_unitario: Number(fi.precio_unitario || s?.precio || 0),
            stock_disponible: null,
            aplica_a: s?.aplica_a || "todos",
          };
        })
        .filter(Boolean);

      setClienteId(
        facturaRehacer.cliente_id ||
          facturaRehacer.clientes?.id ||
          null
      );
      setVehiculoRehacerId(
        facturaRehacer.vehiculo_id ||
          facturaRehacer.vehiculos?.id ||
          null
      );
      setItems(reconstruidos);
      setNotasFactura(
        [
          facturaRehacer.notas,
          `Rehecha desde factura anulada ${facturaRehacer.numero_factura}`,
        ]
          .filter(Boolean)
          .join("\n")
      );
      setEstadoFactura("pagada");
      setPayMethod("efectivo");
      setMontoAbonoInicial("");
      setRehacerAplicadoId(facturaRehacer.id);
      setFacturaOrigenId(facturaRehacer.id);

      if (productosSinStock.length > 0) {
        setMensaje({
          tipo: "error",
          texto:
            `Factura ${facturaRehacer.numero_factura} cargada para rehacer. ` +
            `Estos productos no tienen stock suficiente y no se agregaron automáticamente: ` +
            `${productosSinStock.join(", ")}. Selecciona productos disponibles del inventario.`,
        });
      } else {
        setMensaje({
          tipo: "exito",
          texto:
            `Factura anulada ${facturaRehacer.numero_factura} cargada para rehacer. ` +
            `Los productos fueron actualizados con el stock actual. Revisa y corrige antes de generar.`,
        });
      }

      onFacturaRehacerAplicada?.();
    }

    prepararFacturaRehecha();

    return () => {
      cancelado = true;
    };
  }, [
    facturaRehacer,
    catalogosCargados,
    servicios,
    rehacerAplicadoId,
    onFacturaRehacerAplicada,
  ]);

  const clientesFiltrados = clientes.filter((c) => {
    const q = busquedaCliente.trim().toLowerCase();
    if (!q) return true;

    return (
      (c.nombre_completo || "").toLowerCase().includes(q) ||
      (c.telefono || "").toLowerCase().includes(q) ||
      (c.cedula_rnc || "").toLowerCase().includes(q)
    );
  });
  const clienteSel = clientes.find((c) => c.id === clienteId);
  const vehiculoSel = vehiculos.find((v) => v.id === vehiculoId);
  const tipoVehiculoActivo = vehiculoSel?.tipo || vehicleType;

  const catalogoProductos = productos
    .filter((p) => Number(p.stock_actual || 0) > 0)
    .map((p) => ({
      ...p,
      catalogo_tipo: "producto",
      catalogo_codigo: p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`,
      catalogo_nombre: p.nombre,
      catalogo_precio: Number(p.precio_venta || 0),
    }));

  const catalogoServicios = servicios.map((s) => {
    const categoriaVehiculo =
      vehiculoSel?.categoria ||
      categoriaDefaultParaTipo(vehiculoSel?.tipo || vehicleType);

    const tarifa = tarifasServicios.find(
      (t) =>
        t.servicio_id === s.id &&
        t.categoria_vehiculo === categoriaVehiculo
    );

    return {
      ...s,
      catalogo_tipo: "servicio",
      catalogo_codigo: s.codigo,
      catalogo_nombre: s.nombre,
      catalogo_precio: Number(tarifa?.precio ?? s.precio ?? 0),
      tarifa_categoria: tarifa ? categoriaVehiculo : null,
    };
  });

  const catalogoFiltrado = [...catalogoProductos, ...catalogoServicios].filter((item) => {
    const q = busquedaProducto.trim().toLowerCase();

    const coincideFiltro =
      filtroCatalogo === "todos" ||
      (filtroCatalogo === "productos" && item.catalogo_tipo === "producto") ||
      (filtroCatalogo === "servicios" && item.catalogo_tipo === "servicio") ||
      (filtroCatalogo === "neumaticos" &&
        (
          (item.catalogo_tipo === "producto" && item.categoria === "goma") ||
          (item.catalogo_tipo === "servicio" && item.categoria === "neumaticos")
        )) ||
      (filtroCatalogo === "mantenimiento" &&
        (
          (item.catalogo_tipo === "servicio" && item.categoria === "mantenimiento") ||
          (item.catalogo_tipo === "producto" &&
            [
              "aceite",
              "filtro_aceite",
              "filtro_aire",
              "filtro_combustible",
              "filtro_cabina",
              "refrigerante",
              "liquido_frenos",
              "lubricante",
            ].includes(item.categoria))
        ));

    if (!coincideFiltro) return false;
    if (!q) return true;

    const texto = `${item.catalogo_codigo || ""} ${item.catalogo_nombre || ""} ${item.marca || ""} ${item.medida_especificacion || ""} ${item.categoria || ""}`.toLowerCase();
    return texto.includes(q);
  });

  function productoEsCompatible(p, tipo = tipoVehiculoActivo) {
    const categoriaVehiculo =
      vehiculoSel?.categoria || categoriaDefaultParaTipo(tipo);

    if (p?.aplica_a === "todos") return true;
    if (p?.aplica_a === "ambos") return tipo === "moto" || tipo === "carro";
    if (p?.aplica_a === "moto") return tipo === "moto";
    if (p?.aplica_a === "carro") return tipo === "carro";

    return p?.aplica_a === categoriaVehiculo;
  }

  function servicioEsCompatible(s, tipo = tipoVehiculoActivo) {
    const categoriaVehiculo =
      vehiculoSel?.categoria || categoriaDefaultParaTipo(tipo);

    if (s?.aplica_a === "todos") return true;
    if (s?.aplica_a === "moto") return tipo === "moto";
    if (s?.aplica_a === "carro") return tipo === "carro";
    if (s?.aplica_a === "bicicleta") return tipo === "bicicleta";

    return s?.aplica_a === categoriaVehiculo;
  }

  function etiquetaTipoVehiculo(tipo) {
    if (tipo === "moto") return "motocicleta";
    if (tipo === "bicicleta") return "bicicleta";
    return "vehículo de 4 ruedas";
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
      const existe = prev.find(
        (it) => it.tipo_item === "producto" && it.producto_id === p.id
      );

      if (existe) {
        if (existe.cantidad >= stock) {
          setMensaje({ tipo: "error", texto: `No puedes agregar más de ${stock} unidad(es) de ${p.nombre}.` });
          return prev;
        }

        return prev.map((it) =>
          it.item_key === existe.item_key
            ? { ...it, cantidad: it.cantidad + 1 }
            : it
        );
      }

      return [
        ...prev,
        {
          item_key: `producto-${p.id}`,
          tipo_item: "producto",
          producto_id: p.id,
          servicio_id: null,
          codigo_sku: p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`,
          nombre: p.nombre,
          cantidad: 1,
          precio_unitario: Number(p.precio_venta),
          stock_disponible: stock,
          aplica_a: p.aplica_a,
        },
      ];
    });

    setBusquedaProducto("");
    setBuscadorProductoActivo(false);
    setMensaje(null);
  }

  function agregarServicio(s) {
    if (!vehiculoId || !vehiculoSel) {
      setMensaje({
        tipo: "error",
        texto: "Selecciona primero el vehículo del cliente antes de agregar servicios.",
      });
      return;
    }

    if (!servicioEsCompatible(s, vehiculoSel.tipo)) {
      setMensaje({
        tipo: "error",
        texto: `${s.nombre} no es compatible con ${etiquetaTipoVehiculo(vehiculoSel.tipo)}.`,
      });
      return;
    }

    setItems((prev) => {
      const existe = prev.find(
        (it) => it.tipo_item === "servicio" && it.servicio_id === s.id
      );

      if (existe) {
        return prev.map((it) =>
          it.item_key === existe.item_key
            ? { ...it, cantidad: it.cantidad + 1 }
            : it
        );
      }

      return [
        ...prev,
        {
          item_key: `servicio-${s.id}`,
          tipo_item: "servicio",
          producto_id: null,
          servicio_id: s.id,
          codigo_sku: s.codigo,
          nombre: s.nombre,
          cantidad: 1,
          precio_unitario: Number(s.catalogo_precio ?? s.precio ?? 0),
          stock_disponible: null,
          aplica_a: s.aplica_a,
        },
      ];
    });

    setBusquedaProducto("");
    setBuscadorProductoActivo(false);
    setMensaje(null);
  }

  function quitarItem(item_key) {
    setItems((prev) => prev.filter((it) => it.item_key !== item_key));
  }

  // Los precios registrados ya incluyen ITBIS.
  // Ej.: si el precio de venta es RD$ 50.00, el cliente paga RD$ 50.00, no RD$ 59.00.
  const totalProductos = items
    .filter((it) => it.tipo_item === "producto")
    .reduce((sum, it) => sum + it.cantidad * it.precio_unitario, 0);

  const totalServicios = items
    .filter((it) => it.tipo_item === "servicio")
    .reduce((sum, it) => sum + it.cantidad * it.precio_unitario, 0);

  // Total factura = productos de inventario + servicios realizados.
  // Los precios ya incluyen ITBIS.
  const total = totalProductos + totalServicios;
  const subtotal = total / (1 + ITBIS_RATE);
  const itbis = total - subtotal;

  async function abrirPreviewFactura() {
    const caja = await consultarCajaAbierta();
    if (!caja.abierta) {
      setMensaje({
        tipo: "error",
        texto: "No se puede facturar porque la caja está cerrada. Abre la caja antes de generar una factura.",
      });
      return;
    }

    if (!clienteId || !vehiculoId) {
      setMensaje({ tipo: "error", texto: "Selecciona un cliente y un vehículo antes de continuar." });
      return;
    }

    if (items.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto o servicio." });
      return;
    }

    const itemsIncompatibles = items.filter((it) => {
      if (!it.aplica_a) return false;
      if (it.aplica_a === "todos" || it.aplica_a === "ambos") return false;
      return it.aplica_a !== vehiculoSel?.tipo;
    });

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
        servicio_id: it.servicio_id,
        codigo_sku: it.codigo_sku,
        descripcion_servicio: it.nombre,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
        subtotal_item: it.cantidad * it.precio_unitario,
        productos:
          it.tipo_item === "producto"
            ? { nombre: it.nombre, codigo_sku: it.codigo_sku }
            : null,
      })),
      es_preview: true,
    });
  }

  async function confirmarFactura() {
    const caja = await consultarCajaAbierta();
    if (!caja.abierta) {
      setPreviewFactura(null);
      setMensaje({
        tipo: "error",
        texto: "La caja fue cerrada o no está abierta. No se puede confirmar la factura.",
      });
      return;
    }

    if (!clienteId || !vehiculoId) {
      setMensaje({ tipo: "error", texto: "Selecciona un cliente y un vehículo antes de generar la factura." });
      return;
    }
    if (items.length === 0) {
      setMensaje({ tipo: "error", texto: "Agrega al menos un producto o servicio." });
      return;
    }

    // Solo los productos físicos afectan inventario.
    const itemsProducto = items.filter(
      (it) => it.tipo_item === "producto" && it.producto_id
    );

    let productosActuales = [];

    if (itemsProducto.length > 0) {
      const ids = itemsProducto.map((it) => it.producto_id);

      const { data, error: errStock } = await supabase
        .from("productos")
        .select("id, nombre, stock_actual, precio_venta")
        .in("id", ids);

      if (errStock) {
        setMensaje({
          tipo: "error",
          texto: "No se pudo verificar el inventario: " + errStock.message,
        });
        return;
      }

      productosActuales = data || [];

      for (const item of itemsProducto) {
        const productoActual = productosActuales.find(
          (p) => p.id === item.producto_id
        );

        if (!productoActual) {
          setMensaje({
            tipo: "error",
            texto: `El producto ${item.nombre} ya no existe en inventario.`,
          });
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
        empleado_id: perfil?.id || null,
        factura_origen_id: facturaOrigenId || null,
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
      if (errFactura.code === "23505" && facturaOrigenId) {
        setMensaje({
          tipo: "error",
          texto: "Esta factura anulada ya fue rehecha anteriormente. No se puede generar otra copia.",
        });
        setGuardando(false);
        return;
      }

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
      servicio_id: it.servicio_id,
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

    for (const item of itemsProducto) {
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
        servicio_id: it.servicio_id,
        codigo_sku: it.codigo_sku,
        descripcion_servicio: it.nombre,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
        subtotal_item: it.cantidad * it.precio_unitario,
        productos:
          it.tipo_item === "producto"
            ? { nombre: it.nombre, codigo_sku: it.codigo_sku }
            : null,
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
            <FormField label="Nombre completo" required validation="nombre" value={clienteForm.nombre_completo} onChange={(v) => setClienteForm((f) => ({ ...f, nombre_completo: v }))} placeholder="Ej. Juan Pérez" />
            <FormField label="Cédula" validation="cedula" value={clienteForm.cedula_rnc} placeholder="001-1234567-8" onChange={(v) => setClienteForm((f) => ({ ...f, cedula_rnc: v }))} placeholder="001-0000000-0" />
            <FormField label="Teléfono" required validation="telefono" value={clienteForm.telefono} placeholder="(809) 555-1234" onChange={(v) => setClienteForm((f) => ({ ...f, telefono: v }))} placeholder="809-000-0000" />
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 18 }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 14, color: C.ink, marginBottom: 10 }}>Datos del vehículo</div>
          <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <div>
              <label style={labelStyle()}>Tipo de vehículo *</label>
              <select
                value={clienteForm.tipo_vehiculo}
                required
                data-required="true"
                onChange={(e) => {
                  const tipo = e.target.value;
                  setClienteForm((f) => ({
                    ...f,
                    tipo_vehiculo: tipo,
                    categoria_vehiculo: categoriaDefaultParaTipo(tipo),
                  }));
                }}
                style={inputStyle()}
              >
                <option value="carro">Vehículo de 4 ruedas</option>
                <option value="moto">Motocicleta</option>
                <option value="bicicleta">Bicicleta</option>
              </select>
            </div>
            <div>
              <label style={labelStyle()}>Categoría del vehículo *</label>
              <select
                value={clienteForm.categoria_vehiculo}
                required
                data-required="true"
                onChange={(e) => setClienteForm((f) => ({ ...f, categoria_vehiculo: e.target.value }))}
                style={inputStyle()}
              >
                {categoriasParaTipo(clienteForm.tipo_vehiculo).map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <FormField label="Marca" required validation="nombre" value={clienteForm.marca} onChange={(v) => setClienteForm((f) => ({ ...f, marca: v }))} placeholder="Toyota, Honda..." />
            <FormField label="Modelo" required value={clienteForm.modelo} onChange={(v) => setClienteForm((f) => ({ ...f, modelo: v }))} placeholder="Corolla, Civic..." />
            <FormField label="Placa" validation="placa" value={clienteForm.placa} onChange={(v) => setClienteForm((f) => ({ ...f, placa: v }))} placeholder="A000000" />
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
        <div style={{ flex: "1 1 100%" }}>
          {verificandoCaja ? (
            <div className="gx-caja-status gx-caja-status-warn">Verificando estado de caja...</div>
          ) : cajaAbierta ? (
            <div className="gx-caja-status gx-caja-status-ok">
              Caja abierta • {cajaAbierta.cajero_nombre || "Turno activo"} • {new Date(cajaAbierta.abierto_en).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}
            </div>
          ) : (
            <div className="gx-caja-status gx-caja-status-error">
              Caja cerrada: debes abrir la caja antes de poder generar una factura.
            </div>
          )}
        </div>

        {/* Left column */}
        <div className="gx-side-column" style={{ display: "flex", flexDirection: "column", gap: 20, flex: "1 1 340px", maxWidth: 380 }}>
          {/* Selector tipo de vehículo */}
          <div className="gx-card-mobile" style={{ ...cardStyle, padding: 20 }}>
            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 15, color: C.ink, marginBottom: 12 }}>Tipo de Vehículo</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
              {[
                ["moto", "Motocicleta", Bike],
                ["carro", "Vehículo (4 ruedas)", Car],
                ["bicicleta", "Bicicleta", Bike],
              ].map(([tipo, label, Icon]) => (
                <button
                  key={tipo}
                  onClick={() => setVehicleType(tipo)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    padding: "14px 8px",
                    borderRadius: 10,
                    cursor: "pointer",
                    background: vehicleType === tipo ? C.red : C.bg,
                    border: vehicleType === tipo ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                  }}
                >
                  <Icon size={22} color={vehicleType === tipo ? C.white : C.sub} />
                  <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: vehicleType === tipo ? C.white : C.ink, textAlign: "center" }}>
                    {label}
                  </span>
                </button>
              ))}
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
                        {v.marca} {v.modelo} {v.placa ? `(${v.placa})` : ""} • {labelCategoriaVehiculo(v.categoria || categoriaDefaultParaTipo(v.tipo))}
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

          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {[
              ["todos", "Todos"],
              ["neumaticos", "Neumáticos"],
              ["mantenimiento", "Mantenimiento"],
              ["productos", "Productos"],
              ["servicios", "Servicios"],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFiltroCatalogo(value)}
                style={{
                  padding: "7px 10px",
                  borderRadius: 18,
                  cursor: "pointer",
                  border: filtroCatalogo === value ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                  background: filtroCatalogo === value ? C.red : C.bg,
                  color: filtroCatalogo === value ? C.white : C.ink,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 10,
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 12, background: C.bg, borderRadius: 8 }}>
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
                placeholder="Buscar producto o servicio..."
                style={{ flex: 1, border: "none", background: "transparent", outline: "none", fontFamily: "Inter, sans-serif", fontSize: 13, color: C.ink }}
              />
            </div>

            {buscadorProductoActivo && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 20,
                  top: "100%",
                  left: 0,
                  right: 0,
                  marginTop: 4,
                  background: C.white,
                  border: `1px solid ${C.border}`,
                  borderRadius: 8,
                  maxHeight: 320,
                  overflowY: "auto",
                  boxShadow: "0 8px 22px rgba(0,0,0,0.12)",
                }}
              >
                {catalogoFiltrado.length === 0 ? (
                  <div style={{ padding: 12, fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                    No hay productos o servicios que coincidan.
                  </div>
                ) : (
                  catalogoFiltrado.map((item) => {
                    const esProducto = item.catalogo_tipo === "producto";
                    const compatible = vehiculoSel
                      ? esProducto
                        ? productoEsCompatible(item, vehiculoSel.tipo)
                        : servicioEsCompatible(item, vehiculoSel.tipo)
                      : false;

                    return (
                      <div
                        key={`${item.catalogo_tipo}-${item.id}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          esProducto
                            ? agregarProducto(item)
                            : agregarServicio(item)
                        }
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 12,
                          padding: 11,
                          cursor: "pointer",
                          borderBottom: `1px solid ${C.border}`,
                          background:
                            vehiculoSel && !compatible ? C.redBg : C.white,
                          opacity:
                            vehiculoSel && !compatible ? 0.7 : 1,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                            <span
                              style={{
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: esProducto ? C.orangeBg : C.greenBg,
                                color: esProducto ? C.orange : C.green,
                                fontFamily: "Inter, sans-serif",
                                fontWeight: 800,
                                fontSize: 8,
                              }}
                            >
                              {esProducto ? "PRODUCTO" : "SERVICIO"}
                            </span>
                            <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}>
                              {item.catalogo_nombre}
                            </strong>
                          </div>

                          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 4 }}>
                            {item.catalogo_codigo}
                            {esProducto
                              ? ` • Stock: ${item.stock_actual ?? 0}`
                              : ` • ${(item.categoria || "").replaceAll("_", " ")}`}
                            {" • "}
                            {labelAplicaCategoria(item.aplica_a)}
                          </div>

                          {vehiculoSel && !compatible && (
                            <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.red, marginTop: 4 }}>
                              NO COMPATIBLE con el vehículo seleccionado.
                            </div>
                          )}
                        </div>

                        <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.red, whiteSpace: "nowrap" }}>
                          {formatMoney(item.catalogo_precio)}
                        </strong>
                      </div>
                    );
                  })
                )}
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
              <div key={it.item_key} style={{ display: "flex", alignItems: "center", padding: 12, borderBottom: `1px solid ${C.border}`, gap: 8 }}>
                <span style={{ flex: "0 0 100px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.sub }}>
                  {it.codigo_sku || (it.tipo_item === "servicio" ? `SRV-${it.servicio_id}` : `PRD-${String(it.producto_id).padStart(4, "0")}`)}
                </span>
                <span style={{ flex: 1, fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{it.nombre}</span>
                <input
                  type="number"
                  min="1"
                  value={it.cantidad}
                  onChange={(e) => {
                    const v = Math.max(1, parseInt(e.target.value || "1", 10));
                    setItems((prev) =>
                      prev.map((x) => {
                        if (x.item_key !== it.item_key) return x;

                        if (
                          x.tipo_item === "producto" &&
                          x.stock_disponible != null &&
                          v > x.stock_disponible
                        ) {
                          setMensaje({
                            tipo: "error",
                            texto: `Stock máximo disponible para ${x.nombre}: ${x.stock_disponible}.`,
                          });
                          return { ...x, cantidad: x.stock_disponible };
                        }

                        return { ...x, cantidad: v };
                      })
                    );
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
                <button onClick={() => quitarItem(it.item_key)} style={{ flex: "0 0 24px", background: "none", border: "none", cursor: "pointer" }}>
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
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Productos:</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>{formatMoney(totalProductos)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: C.sub }}>Servicios:</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.ink }}>{formatMoney(totalServicios)}</span>
              </div>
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
                disabled={guardando || verificandoCaja || !cajaAbierta}
                style={{
                  padding: "10px 24px",
                  background: C.red,
                  border: "none",
                  borderRadius: 8,
                  cursor: guardando || verificandoCaja || !cajaAbierta ? "not-allowed" : "pointer",
                  opacity: guardando || verificandoCaja || !cajaAbierta ? 0.5 : 1,
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: 13,
                  color: C.white,
                }}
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
