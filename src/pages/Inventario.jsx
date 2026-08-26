import { useState, useEffect } from "react";
import { Search, X, Save, PackagePlus, Pencil } from "lucide-react";
import { supabase } from "../supabaseClient";
import Modal from "../components/common/Modal";
import FormField from "../components/common/FormField";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";
import {
  opcionesAplicaCategorias,
  labelAplicaCategoria,
} from "../utils/vehicleCategories";


const STATUS_STYLE = {
  "Disponible": { bg: C.greenBg, color: C.green },
  "Bajo Stock": { bg: C.orangeBg, color: C.orange },
  "Agotado": { bg: C.redBg, color: C.red },
};

function productStatus(stock, stockMinimo) {
  if (stock <= 0) return "Agotado";
  if (stock <= stockMinimo) return "Bajo Stock";
  return "Disponible";
}

export default function InventarioScreen({ perfil }) {
  const esAdmin = perfil?.rol === "administrador";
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
    aplica_a: "todos",
    precio_venta: "",
    stock_minimo: "1",
  });

  const [productoForm, setProductoForm] = useState({
    nombre: "",
    codigo_sku: "",
    categoria: "goma",
    marca: "",
    medida_especificacion: "",
    aplica_a: "todos",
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
      aplica_a: "todos",
      precio_venta: "",
      stock_actual: "0",
      stock_minimo: "1",
    });
  }

  async function guardarNuevoProducto() {
    if (!esAdmin) return;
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
      aplica_a: producto.aplica_a || "todos",
      precio_venta: String(producto.precio_venta ?? ""),
      stock_minimo: String(producto.stock_minimo ?? 0),
    });
    setMensajeInventario(null);
    setMostrarEditarProducto(true);
  }

  async function guardarEdicionProducto() {
    if (!esAdmin) return;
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
    if (!esAdmin) return;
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
      {esAdmin && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          <FormField
            label="Nombre del producto"
            required
            value={productoEditForm.nombre}
            onChange={(v) => setProductoEditForm((f) => ({ ...f, nombre: v }))}
          />

          <div>
            <label style={labelStyle()}>Código / SKU</label>
            <div style={{ ...inputStyle(), display: "flex", alignItems: "center", color: C.sub, fontWeight: 700 }}>
              {productoEditForm.codigo_sku || "Se genera automáticamente"}
            </div>
          </div>

          <div>
            <label style={labelStyle()}>Categoría *</label>
            <select
              value={productoEditForm.categoria}
              onChange={(e) => setProductoEditForm((f) => ({ ...f, categoria: e.target.value }))}
              style={inputStyle()}
            >
              <option value="goma">Goma / Neumático</option>
              <option value="aceite">Aceite</option>
              <option value="filtro_aceite">Filtro de aceite</option>
              <option value="filtro_aire">Filtro de aire</option>
              <option value="filtro_combustible">Filtro de combustible</option>
              <option value="filtro_cabina">Filtro de cabina</option>
              <option value="refrigerante">Refrigerante</option>
              <option value="liquido_frenos">Líquido de frenos</option>
              <option value="liquido_sellante">Líquido sellante</option>
              <option value="lubricante">Lubricante / Grasa</option>
              <option value="limpieza">Producto de limpieza</option>
              <option value="accesorio">Accesorio</option>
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
              {opcionesAplicaCategorias().map((op) => (
                <option key={op.value} value={op.value}>{op.label}</option>
              ))}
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
      )}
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
          <div>
            <label style={labelStyle()}>Código / SKU</label>
            <div
              className="gx-readonly-field"
              style={{
                ...inputStyle(),
                display: "flex",
                alignItems: "center",
                color: C.sub,
                fontWeight: 700,
              }}
            >
              Se genera automáticamente al guardar
            </div>
          </div>

          <div>
            <label style={labelStyle()}>Categoría *</label>
            <select
              value={productoForm.categoria}
              required
              data-required="true"
              onChange={(e) => setProductoForm((f) => ({ ...f, categoria: e.target.value }))}
              style={inputStyle()}
            >
              <option value="goma">Goma / Neumático</option>
              <option value="aceite">Aceite</option>
              <option value="filtro_aceite">Filtro de aceite</option>
              <option value="filtro_aire">Filtro de aire</option>
              <option value="filtro_combustible">Filtro de combustible</option>
              <option value="filtro_cabina">Filtro de cabina</option>
              <option value="refrigerante">Refrigerante</option>
              <option value="liquido_frenos">Líquido de frenos</option>
              <option value="liquido_sellante">Líquido sellante</option>
              <option value="lubricante">Lubricante / Grasa</option>
              <option value="limpieza">Producto de limpieza</option>
              <option value="accesorio">Accesorio</option>
              <option value="herramienta">Herramienta</option>
              <option value="otro">Otro</option>
            </select>
          </div>

          <FormField label="Marca" value={productoForm.marca} onChange={(v) => setProductoForm((f) => ({ ...f, marca: v }))} placeholder="Goodyear" />
          <FormField label="Medida / especificación" value={productoForm.medida_especificacion} onChange={(v) => setProductoForm((f) => ({ ...f, medida_especificacion: v }))} placeholder="195/65R15" />
          <div>
            <label style={labelStyle()}>Aplica a</label>
            <select
              value={productoForm.aplica_a}
              required
              data-required="true"
              onChange={(e) => setProductoForm((f) => ({ ...f, aplica_a: e.target.value }))}
              style={inputStyle()}
            >
              {opcionesAplicaCategorias().map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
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
      <PageHeader title="Inventario de Taller" subtitle="Busque, edite y ajuste productos para todas las categorías de vehículos." />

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
              {esAdmin && (
                <button
                  onClick={() => { resetProductoForm(); setMostrarNuevoProducto(true); }}
                  style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 10px", borderRadius: 20, cursor: "pointer", background: C.red, border: "none", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
                >
                  <PackagePlus size={13} /> NUEVO PRODUCTO
                </button>
              )}
            </div>
          </div>

          <div>
            <div style={{ display: "flex", padding: 12, background: C.ink, borderRadius: 6, gap: 8 }}>
              <span style={{ width: 44 }} />
              <span style={{ flex: 1, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>NEUMÁTICO / DETALLE</span>
              <span style={{ flex: "0 0 100px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>DISPONIBILIDAD</span>
              <span style={{ flex: "0 0 110px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 12, color: C.white }}>ESTADO</span>
              {esAdmin && (
                <span style={{ flex: "0 0 70px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}>EDITAR</span>
              )}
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
                  className="gx-inventory-row"
                  key={p.id}
                  onClick={() => setSelectedProductId(p.id)}
                  style={{
                    display: "flex", alignItems: "center", padding: 12, borderBottom: `1px solid ${C.border}`, gap: 8,
                    cursor: "pointer", background: isSelected ? C.orangeBg : "transparent",
                  }}
                >
                  
                  <div style={{ flex: 1, paddingLeft: 12 }}>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.ink }}>{p.nombre}</div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>
                      Código: {p.codigo_sku || `PRD-${String(p.id).padStart(4, "0")}`} • Categoría: {(p.categoria || "—").replaceAll("_", " ")} • Marca: {p.marca || "—"} • Medida: {p.medida_especificacion || "—"}
                    </div>
                    <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: p.aplica_a === "moto" ? C.orange : p.aplica_a === "carro" ? C.red : C.green, marginTop: 3 }}>
                      Aplica a: {labelAplicaCategoria(p.aplica_a)}
                    </div>
                  </div>
                  <span style={{ flex: "0 0 100px", textAlign: "center", fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: 13, color: C.ink }}>{p.stock_actual} uds</span>
                  <div style={{ flex: "0 0 110px", display: "flex", justifyContent: "center" }}>
                    <span style={{ background: s.bg, color: s.color, borderRadius: 6, padding: "4px 10px", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}>{status}</span>
                  </div>
                  {esAdmin && (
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
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {esAdmin && (
          <>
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
            {esAdmin ? (
              <button
                onClick={registrarAjuste}
                style={{ padding: 12, background: C.red, border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, color: C.white }}
              >
                REGISTRAR AJUSTE
              </button>
) : null}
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
          </>
        )}
      </div>
    </>
  );
}
