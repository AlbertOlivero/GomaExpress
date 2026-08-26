import { useState, useEffect } from "react";
import { Search, Plus, Save, Pencil } from "lucide-react";
import { supabase } from "../supabaseClient";
import Modal from "../components/common/Modal";
import FormField from "../components/common/FormField";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";

const CATEGORIAS_VEHICULO = [
  { value: "bicicleta", label: "Bicicleta", tipo: "bicicleta" },
  { value: "motocicleta", label: "Motocicleta", tipo: "moto" },
  { value: "automovil", label: "Automóvil", tipo: "carro" },
  { value: "suv_jeepeta", label: "SUV / Jeepeta", tipo: "carro" },
  { value: "pickup_camioneta", label: "Pickup / Camioneta", tipo: "carro" },
  { value: "van_minibus", label: "Van / Minibús", tipo: "carro" },
  { value: "guagua_autobus", label: "Guagua / Autobús", tipo: "carro" },
  { value: "camion_liviano", label: "Camión liviano", tipo: "carro" },
  { value: "camion_pesado", label: "Camión pesado / Cat. 3", tipo: "carro" },
];

function opcionesAplicaCategorias() {
  return [
    { value: "todos", label: "Todas las categorías" },
    ...CATEGORIAS_VEHICULO.map((c) => ({ value: c.value, label: c.label })),
  ];
}

function labelCategoriaVehiculo(value) {
  return CATEGORIAS_VEHICULO.find((c) => c.value === value)?.label || value || "Sin categoría";
}

function formatMoney(value) {
  return `RD$ ${Number(value || 0).toLocaleString("es-DO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function labelAplicaCategoria(value) {
  if (value === "todos") return "Todas las categorías";
  if (value === "ambos") return "Moto + Automóvil";
  if (value === "moto") return "Motocicleta";
  if (value === "carro") return "Vehículo de 4 ruedas";
  return labelCategoriaVehiculo(value);
}

export default function ServiciosScreen({ perfil }) {
  const esAdmin = perfil?.rol === "administrador";
  const [servicios, setServicios] = useState([]);
  const [tarifas, setTarifas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("todos");
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const [form, setForm] = useState({
    codigo: "",
    nombre: "",
    categoria: "neumaticos",
    descripcion: "",
    precio: "",
    aplica_a: "todos",
    activo: true,
    tarifas: {},
  });

  async function cargarServicios() {
    setLoading(true);
    const { data, error } = await supabase
      .from("servicios")
      .select("*")
      .order("nombre");

    if (error) {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar los servicios: " + error.message });
      setServicios([]);
    } else {
      setServicios(data || []);
    }

    const { data: tarifasData, error: tarifasError } = await supabase
      .from("servicio_precios")
      .select("*");

    if (tarifasError) {
      setMensaje({ tipo: "error", texto: "No se pudieron cargar las tarifas: " + tarifasError.message });
      setTarifas([]);
    } else {
      setTarifas(tarifasData || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    cargarServicios();
  }, []);

  function abrirNuevo() {
    setEditando(null);
    setForm({
      codigo: "",
      nombre: "",
      categoria: "neumaticos",
      descripcion: "",
      precio: "",
      aplica_a: "todos",
      activo: true,
      tarifas: Object.fromEntries(CATEGORIAS_VEHICULO.map((c) => [c.value, ""])),
    });
    setMensaje(null);
    setMostrarModal(true);
  }

  function abrirEditar(s) {
    setEditando(s);
    setForm({
      codigo: s.codigo || "",
      nombre: s.nombre || "",
      categoria: s.categoria || "neumaticos",
      descripcion: s.descripcion || "",
      precio: String(s.precio ?? ""),
      aplica_a: s.aplica_a || "todos",
      activo: s.activo !== false,
      tarifas: Object.fromEntries(
        CATEGORIAS_VEHICULO.map((c) => {
          const tarifa = tarifas.find(
            (t) => t.servicio_id === s.id && t.categoria_vehiculo === c.value
          );
          return [c.value, tarifa ? String(tarifa.precio) : ""];
        })
      ),
    });
    setMensaje(null);
    setMostrarModal(true);
  }

  async function guardarServicio() {
    if (!esAdmin) return;
    if (!form.nombre.trim() || !form.precio) {
      setMensaje({ tipo: "error", texto: "Nombre y precio son obligatorios." });
      return;
    }

    const precio = Number(form.precio);
    if (!Number.isFinite(precio) || precio < 0) {
      setMensaje({ tipo: "error", texto: "El precio no es válido." });
      return;
    }

    setGuardando(true);
    setMensaje(null);

    const payload = {
      nombre: form.nombre.trim(),
      categoria: form.categoria,
      descripcion: form.descripcion.trim() || null,
      precio,
      aplica_a: form.aplica_a,
      activo: form.activo,
    };

    let result;
    if (editando) {
      result = await supabase
        .from("servicios")
        .update(payload)
        .eq("id", editando.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("servicios")
        .insert(payload)
        .select()
        .single();
    }

    if (result.error) {
      setMensaje({
        tipo: "error",
        texto: "No se pudo guardar el servicio: " + result.error.message,
      });
      setGuardando(false);
      return;
    }

    const servicioGuardado = result.data;

    const tarifasPayload = CATEGORIAS_VEHICULO
      .filter((c) => String(form.tarifas?.[c.value] ?? "").trim() !== "")
      .map((c) => ({
        servicio_id: servicioGuardado.id,
        categoria_vehiculo: c.value,
        precio: Number(form.tarifas[c.value]),
      }))
      .filter((t) => Number.isFinite(t.precio) && t.precio >= 0);

    if (tarifasPayload.length > 0) {
      const { error: tarifasError } = await supabase
        .from("servicio_precios")
        .upsert(tarifasPayload, {
          onConflict: "servicio_id,categoria_vehiculo",
        });

      if (tarifasError) {
        setMensaje({
          tipo: "error",
          texto: "El servicio se guardó, pero hubo un error al guardar las tarifas: " + tarifasError.message,
        });
        setGuardando(false);
        return;
      }
    }

    setMostrarModal(false);
    setMensaje({
      tipo: "exito",
      texto: editando ? "Servicio actualizado correctamente." : "Servicio creado correctamente.",
    });
    await cargarServicios();
    setGuardando(false);
  }

  const filtrados = servicios.filter((s) => {
    const q = busqueda.trim().toLowerCase();
    const coincideCategoria = filtroCategoria === "todos" || s.categoria === filtroCategoria;
    const coincideTexto =
      !q ||
      `${s.codigo || ""} ${s.nombre || ""} ${s.descripcion || ""}`.toLowerCase().includes(q);

    return coincideCategoria && coincideTexto;
  });

  return (
    <>
      {mostrarModal && (
        <Modal
          title={editando ? "Editar servicio" : "Registrar nuevo servicio"}
          subtitle="Los servicios no manejan stock; representan mano de obra o trabajos realizados."
          onClose={() => !guardando && setMostrarModal(false)}
          width={760}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <div>
                <label style={labelStyle()}>Código</label>
                <div style={{ ...inputStyle(), display: "flex", alignItems: "center", color: C.sub, fontWeight: 700 }}>
                  {editando ? (form.codigo || "—") : "Se genera automáticamente al guardar"}
                </div>
              </div>
              <FormField label="Nombre del servicio" required value={form.nombre} onChange={(v) => setForm((f) => ({ ...f, nombre: v }))} />

              <div>
                <label style={labelStyle()}>Categoría *</label>
                <select value={form.categoria} required data-required="true" onChange={(e) => setForm((f) => ({ ...f, categoria: e.target.value }))} style={inputStyle()}>
                  <option value="neumaticos">Neumáticos</option>
                  <option value="mantenimiento">Mantenimiento</option>
                  <option value="lubricacion">Lubricación</option>
                  <option value="revision">Revisión</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              <div>
                <label style={labelStyle()}>Aplica a *</label>
                <select value={form.aplica_a} required data-required="true" onChange={(e) => setForm((f) => ({ ...f, aplica_a: e.target.value }))} style={inputStyle()}>
                  {opcionesAplicaCategorias().map((op) => (
                    <option key={op.value} value={op.value}>{op.label}</option>
                  ))}
                </select>
              </div>

              <FormField label="Precio (RD$)" required type="number" value={form.precio} onChange={(v) => setForm((f) => ({ ...f, precio: v }))} />
            </div>

            <div style={{ padding: 14, background: C.bg, borderRadius: 9, border: `1px solid ${C.border}` }}>
              <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 12, color: C.ink }}>
                Tarifas por categoría de vehículo
              </div>
              <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 3, marginBottom: 12 }}>
                Si una categoría tiene una tarifa específica, Facturación la utilizará automáticamente. Si está vacía, se usa el precio base.
              </div>

              <div className="gx-form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
                {CATEGORIAS_VEHICULO.map((cat) => (
                  <div key={cat.value}>
                    <label style={labelStyle()}>{cat.label}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.tarifas?.[cat.value] ?? ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          tarifas: {
                            ...f.tarifas,
                            [cat.value]: e.target.value,
                          },
                        }))
                      }
                      placeholder={`Precio base: ${form.precio || "0"}`}
                      style={inputStyle()}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label style={labelStyle()}>Descripción</label>
              <textarea
                rows={3}
                value={form.descripcion}
                onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                placeholder="Describe brevemente el trabajo..."
                style={{ ...inputStyle(), resize: "vertical" }}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "Inter, sans-serif", fontSize: 11, color: C.ink }}>
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
              />
              Servicio activo
            </label>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                className="gx-client-service-cancel"
                onClick={() => setMostrarModal(false)}
                disabled={guardando}
              >
                CANCELAR
              </button>
              <button
                onClick={guardarServicio}
                disabled={guardando}
                style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: guardando ? "default" : "pointer", color: C.white, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}
              >
                <Save size={14} /> {guardando ? "GUARDANDO..." : "GUARDAR SERVICIO"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <PageHeader
        title="Catálogo de Servicios"
        subtitle="Administra los trabajos y precios que ofrece GomaExpress."
        right={
          esAdmin ? (
            <button
              onClick={abrirNuevo}
              style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 14px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", color: C.white, fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11 }}
            >
              <Plus size={14} /> NUEVO SERVICIO
            </button>
          ) : null
        }
      />

      <div className="gx-screen-pad" style={{ padding: 32, display: "flex", flexDirection: "column", gap: 16 }}>
        {mensaje && (
          <div style={{ padding: 12, borderRadius: 8, background: mensaje.tipo === "exito" ? C.greenBg : C.redBg }}>
            <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: mensaje.tipo === "exito" ? C.green : C.red }}>
              {mensaje.texto}
            </span>
          </div>
        )}

        <div className="gx-card-mobile" style={{ ...cardStyle, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
            <div style={{ flex: "1 1 300px", display: "flex", alignItems: "center", gap: 8, padding: 10, background: C.bg, borderRadius: 8 }}>
              <Search size={15} color={C.sub} />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por código, servicio o descripción..."
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontFamily: "Inter, sans-serif", fontSize: 12, color: C.ink }}
              />
            </div>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[
                ["todos", "Todos"],
                ["neumaticos", "Neumáticos"],
                ["mantenimiento", "Mantenimiento"],
                ["lubricacion", "Lubricación"],
                ["revision", "Revisión"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFiltroCategoria(value)}
                  style={{
                    padding: "7px 10px",
                    borderRadius: 18,
                    cursor: "pointer",
                    border: filtroCategoria === value ? `1px solid ${C.red}` : `1px solid ${C.border}`,
                    background: filtroCategoria === value ? C.red : C.bg,
                    color: filtroCategoria === value ? C.white : C.ink,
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

          {loading ? (
            <div style={{ padding: 20, fontFamily: "Inter, sans-serif", fontSize: 11, color: C.sub }}>Cargando servicios...</div>
          ) : (
            <div className="gx-table-scroll" style={{ overflowX: "auto" }}>
              <div style={{ minWidth: 760 }}>
                <div style={{ display: "grid", gridTemplateColumns: esAdmin
                    ? "100px 1fr 130px 130px 120px 90px"
                    : "100px 1fr 130px 130px 120px", gap: 8, padding: 10, background: C.ink, borderRadius: 6 }}>
                  {(esAdmin
                    ? ["CÓDIGO", "SERVICIO", "CATEGORÍA", "APLICA A", "PRECIO", "EDITAR"]
                    : ["CÓDIGO", "SERVICIO", "CATEGORÍA", "APLICA A", "PRECIO"]
                  ).map((h, i) => (
                    <span key={h} style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 9, color: C.white, textAlign: i === 4 ? "right" : "left" }}>{h}</span>
                  ))}
                </div>

                {filtrados.map((s) => (
                  <div
                    className="gx-service-row"
                    key={s.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: esAdmin
                        ? "100px 1fr 130px 130px 120px 90px"
                        : "100px 1fr 130px 130px 120px",
                      gap: 8,
                      padding: "11px 10px",
                      borderBottom: `1px solid ${C.border}`,
                      alignItems: "center",
                      opacity: s.activo ? 1 : 0.5,
                    }}
                  >
                    <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 10, color: C.red }}>{s.codigo}</span>
                    <div>
                      <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.ink }}>{s.nombre}</div>
                      {s.descripcion && <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: C.sub, marginTop: 3 }}>{s.descripcion}</div>}
                    </div>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, textTransform: "capitalize" }}>{s.categoria.replaceAll("_", " ")}</span>
                    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink }}>{labelAplicaCategoria(s.aplica_a)}</span>
                    <strong style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.ink, textAlign: "right" }}>{formatMoney(s.precio)}</strong>
                    {esAdmin && (
                      <button
                        onClick={() => abrirEditar(s)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "7px 10px", border: "none", background: C.red, color: C.white, borderRadius: 6, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 8 }}
                      >
                        <Pencil size={11} color={C.white} /> EDITAR
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
