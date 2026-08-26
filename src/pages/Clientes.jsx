import { useState, useEffect } from "react";
import { Search, Car, Bike, Plus, Save, UserRoundPlus, Pencil } from "lucide-react";
import { supabase } from "../supabaseClient";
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
} from "../utils/vehicleCategories";


function formatMoney(value) {
  return `RD$ ${Number(value || 0).toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ClientesScreen() {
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
    categoria: "automovil",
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
    categoria: "automovil",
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
        categoria: nuevoVehiculo.categoria,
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
    setNuevoVehiculo({ tipo: "carro", categoria: "automovil", marca: "", modelo: "", placa: "", subtipo: "" });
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

    const erroresCliente = [];
    if (validateValue(clienteEditForm.nombre_completo, { required: true, validation: "nombre" })) erroresCliente.push("Nombre completo");
    if (validateValue(clienteEditForm.telefono, { required: true, validation: "telefono" })) erroresCliente.push("Teléfono");
    if (validateValue(clienteEditForm.cedula_rnc, { validation: "cedula" })) erroresCliente.push("Cédula");

    if (erroresCliente.length) {
      setMensajeClientes({
        tipo: "error",
        texto: `Revisa los campos marcados en rojo: ${erroresCliente.join(", ")}.`,
      });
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
      categoria: v.categoria || categoriaDefaultParaTipo(v.tipo || "carro"),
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
        categoria: vehiculoEditForm.categoria,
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
          <button className="gx-client-service-cancel" onClick={() => setMostrarNuevoCliente(false)} disabled={guardandoCliente}>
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
          <select
            value={nuevoVehiculo.tipo}
            onChange={(e) => {
              const tipo = e.target.value;
              setNuevoVehiculo((f) => ({
                ...f,
                tipo,
                categoria: categoriaDefaultParaTipo(tipo),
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
          <label style={labelStyle()}>Categoría *</label>
          <select
            value={nuevoVehiculo.categoria}
            onChange={(e) => setNuevoVehiculo((f) => ({ ...f, categoria: e.target.value }))}
            style={inputStyle()}
          >
            {categoriasParaTipo(nuevoVehiculo.tipo).map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <FormField label="Marca" required validation="nombre" value={nuevoVehiculo.marca} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, marca: v }))} placeholder="Toyota" />
        <FormField label="Modelo" required value={nuevoVehiculo.modelo} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, modelo: v }))} placeholder="Corolla" />
        <FormField label="Placa" validation="placa" value={nuevoVehiculo.placa} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, placa: v }))} placeholder="A000000" />
        <FormField label="Subtipo" value={nuevoVehiculo.subtipo} onChange={(v) => setNuevoVehiculo((f) => ({ ...f, subtipo: v }))} placeholder="Sedán, SUV, scooter..." />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <button className="gx-client-service-cancel" onClick={() => setMostrarNuevoVehiculo(false)} disabled={guardandoVehiculo}>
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
        <FormField label="Nombre completo" required validation="nombre" value={clienteEditForm.nombre_completo} onChange={(v) => setClienteEditForm((f) => ({ ...f, nombre_completo: v }))} />
        <FormField label="Cédula" validation="cedula" value={clienteEditForm.cedula_rnc} placeholder="001-1234567-8" onChange={(v) => setClienteEditForm((f) => ({ ...f, cedula_rnc: v }))} />
        <FormField label="Teléfono" required validation="telefono" value={clienteEditForm.telefono} placeholder="(809) 555-1234" onChange={(v) => setClienteEditForm((f) => ({ ...f, telefono: v }))} />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="gx-client-service-cancel" onClick={() => setMostrarEditarCliente(false)} disabled={guardandoEdicionCliente}>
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
          <select
            value={vehiculoEditForm.tipo}
            onChange={(e) => {
              const tipo = e.target.value;
              setVehiculoEditForm((f) => ({
                ...f,
                tipo,
                categoria: categoriaDefaultParaTipo(tipo),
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
          <label style={labelStyle()}>Categoría *</label>
          <select
            value={vehiculoEditForm.categoria}
            onChange={(e) => setVehiculoEditForm((f) => ({ ...f, categoria: e.target.value }))}
            style={inputStyle()}
          >
            {categoriasParaTipo(vehiculoEditForm.tipo).map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <FormField label="Marca" required validation="nombre" value={vehiculoEditForm.marca} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, marca: v }))} />
        <FormField label="Modelo" required value={vehiculoEditForm.modelo} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, modelo: v }))} />
        <FormField label="Placa" validation="placa" value={vehiculoEditForm.placa} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, placa: v }))} />
        <FormField label="Subtipo" value={vehiculoEditForm.subtipo} onChange={(v) => setVehiculoEditForm((f) => ({ ...f, subtipo: v }))} placeholder="Sedán, SUV, scooter..." />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
        <button className="gx-client-service-cancel" onClick={() => setMostrarEditarVehiculo(false)} disabled={guardandoEdicionVehiculo}>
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
                      setNuevoVehiculo({ tipo: "carro", categoria: "automovil", marca: "", modelo: "", placa: "", subtipo: "" });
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
                          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: C.sub }}>
                            Categoría: {labelCategoriaVehiculo(v.categoria || categoriaDefaultParaTipo(v.tipo))}
                          </div>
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
