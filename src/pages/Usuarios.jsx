import { useEffect, useState } from "react";
import { Search, UserRoundPlus } from "lucide-react";
import { supabase } from "../supabaseClient";
import Modal from "../components/common/Modal";
import FormField from "../components/common/FormField";
import PageHeader from "../components/common/PageHeader";
import { C, cardStyle, inputStyle, labelStyle } from "../styles/theme";
import { VALIDATION_RULES, validarEmailEstricto } from "../utils/validators";

export default function UsuariosScreen({ perfilActual }) {
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cambiandoId, setCambiandoId] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [emailTocado, setEmailTocado] = useState(false);

  const [form, setForm] = useState({
    nombre: "",
    email: "",
    password: "",
    rol: "cajero",
  });

  async function cargarEmpleados() {
    setLoading(true);

    const { data, error } = await supabase
      .from("empleados")
      .select("id, user_id, nombre, email, rol, activo, creado_en, ultimo_acceso")
      .order("creado_en", { ascending: false });

    if (error) {
      setMensaje({
        tipo: "error",
        texto: "No se pudieron cargar los usuarios: " + error.message,
      });
      setEmpleados([]);
    } else {
      setEmpleados(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    cargarEmpleados();
  }, []);

  function abrirNuevoUsuario() {
    setForm({
      nombre: "",
      email: "",
      password: "",
      rol: "cajero",
    });
    setMensaje(null);
    setEmailTocado(false);
    setMostrarNuevo(true);
  }

  async function crearUsuario() {
    const nombre = form.nombre.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!nombre || !email || !password) {
      setMensaje({
        tipo: "error",
        texto: "Nombre, correo y contraseña temporal son obligatorios.",
      });
      return;
    }

    if (!VALIDATION_RULES.nombre.test(nombre)) {
      setMensaje({
        tipo: "error",
        texto: "El nombre contiene caracteres no compatibles.",
      });
      return;
    }

    const validacionEmail = validarEmailEstricto(email);

    if (!validacionEmail.ok) {
      setMensaje({
        tipo: "error",
        texto: validacionEmail.mensaje,
      });
      return;
    }

    if (password.length < 8) {
      setMensaje({
        tipo: "error",
        texto: "La contraseña temporal debe tener al menos 8 caracteres.",
      });
      return;
    }

    setGuardando(true);
    setMensaje(null);

    const { data, error } = await supabase.functions.invoke("crear-empleado", {
      body: {
        nombre,
        email,
        password,
        rol: form.rol,
      },
    });

    if (error) {
      setMensaje({
        tipo: "error",
        texto: "No se pudo crear el usuario: " + (error.message || "Error al invocar la función."),
      });
      setGuardando(false);
      return;
    }

    if (data?.error) {
      setMensaje({
        tipo: "error",
        texto: "No se pudo crear el usuario: " + data.error,
      });
      setGuardando(false);
      return;
    }

    setMostrarNuevo(false);
    setMensaje({
      tipo: "exito",
      texto: `${nombre} fue creado correctamente como ${form.rol === "administrador" ? "Administrador" : "Cajero"}.`,
    });

    await cargarEmpleados();
    setGuardando(false);
  }

  async function cambiarEstado(empleado) {
    if (empleado.id === perfilActual?.id && empleado.activo) {
      setMensaje({
        tipo: "error",
        texto: "No puedes desactivar tu propio usuario mientras tienes la sesión abierta.",
      });
      return;
    }

    const nuevoEstado = !empleado.activo;
    const verbo = nuevoEstado ? "reactivar" : "desactivar";

    if (!window.confirm(`¿Deseas ${verbo} a ${empleado.nombre}?`)) return;

    setCambiandoId(empleado.id);
    setMensaje(null);

    const { error } = await supabase
      .from("empleados")
      .update({ activo: nuevoEstado })
      .eq("id", empleado.id);

    if (error) {
      setMensaje({
        tipo: "error",
        texto: `No se pudo ${verbo} el usuario: ${error.message}`,
      });
      setCambiandoId(null);
      return;
    }

    setEmpleados((prev) =>
      prev.map((e) =>
        e.id === empleado.id ? { ...e, activo: nuevoEstado } : e
      )
    );

    setMensaje({
      tipo: "exito",
      texto: `${empleado.nombre} fue ${nuevoEstado ? "reactivado" : "desactivado"} correctamente.`,
    });

    setCambiandoId(null);
  }

  const filtrados = empleados.filter((e) => {
    const q = busqueda.trim().toLowerCase();

    const coincideTexto =
      !q ||
      `${e.nombre || ""} ${e.email || ""} ${e.rol || ""}`
        .toLowerCase()
        .includes(q);

    const coincideEstado =
      filtroEstado === "todos" ||
      (filtroEstado === "activos" && e.activo) ||
      (filtroEstado === "inactivos" && !e.activo);

    return coincideTexto && coincideEstado;
  });

  const totalActivos = empleados.filter((e) => e.activo).length;
  const totalCajeros = empleados.filter((e) => e.activo && e.rol === "cajero").length;
  const totalAdmins = empleados.filter((e) => e.activo && e.rol === "administrador").length;

  return (
    <>
      {mostrarNuevo && (
        <Modal
          title="Crear nuevo usuario"
          subtitle="El empleado podrá iniciar sesión en GomaExpress con el correo y contraseña asignados."
          onClose={() => !guardando && setMostrarNuevo(false)}
          width={680}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              className="gx-form-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 12,
              }}
            >
              <FormField
                label="Nombre completo"
                required
                validation="nombre"
                value={form.nombre}
                onChange={(v) => setForm((f) => ({ ...f, nombre: v }))}
                placeholder="Ej. Juan Pérez"
              />

              <div className="gx-field">
                <label style={labelStyle()}>Correo electrónico *</label>
                <input
                  type="email"
                  value={form.email}
                  autoComplete="off"
                  spellCheck={false}
                  inputMode="email"
                  onBlur={() => setEmailTocado(true)}
                  onChange={(e) => {
                    setForm((f) => ({
                      ...f,
                      email: e.target.value.replace(/\s/g, "").toLowerCase(),
                    }));
                    if (emailTocado) setEmailTocado(true);
                  }}
                  placeholder="juan@gomaexpress.com"
                  className={
                    emailTocado && !validarEmailEstricto(form.email).ok
                      ? "gx-input-error"
                      : ""
                  }
                  style={{
                    ...inputStyle(),
                    ...(emailTocado && !validarEmailEstricto(form.email).ok
                      ? {
                          border: `1px solid ${C.red}`,
                          background: "#FFF8F8",
                        }
                      : {}),
                  }}
                />
                {emailTocado && !validarEmailEstricto(form.email).ok && (
                  <div
                    style={{
                      marginTop: 5,
                      color: C.red,
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {validarEmailEstricto(form.email).mensaje}
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle()}>Rol *</label>
                <select
                  value={form.rol}
                  required
                  data-required="true"
                  onChange={(e) => setForm((f) => ({ ...f, rol: e.target.value }))}
                  style={inputStyle()}
                >
                  <option value="cajero">Cajero</option>
                  <option value="administrador">Administrador</option>
                </select>
              </div>

              <div>
                <label style={labelStyle()}>Contraseña temporal *</label>
                <input
                  type="password"
                  value={form.password}
                  required
                  data-required="true"
                  minLength={8}
                  autoComplete="new-password"
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Mínimo 8 caracteres"
                  style={inputStyle()}
                />
                <div
                  style={{
                    marginTop: 5,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 9,
                    color: C.sub,
                  }}
                >
                  Comparte esta contraseña con el empleado de forma privada.
                </div>
              </div>
            </div>

            {mensaje?.tipo === "error" && (
              <div
                style={{
                  padding: 11,
                  borderRadius: 8,
                  background: C.redBg,
                  color: C.red,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {mensaje.texto}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <button
                className="gx-client-service-cancel"
                onClick={() => setMostrarNuevo(false)}
                disabled={guardando}
              >
                CANCELAR
              </button>

              <button
                onClick={crearUsuario}
                disabled={guardando}
                style={{
                  minHeight: 38,
                  padding: "10px 18px",
                  background: C.red,
                  color: C.white,
                  border: "none",
                  borderRadius: 7,
                  cursor: guardando ? "default" : "pointer",
                  fontWeight: 800,
                  fontSize: 11,
                  opacity: guardando ? 0.65 : 1,
                }}
              >
                {guardando ? "CREANDO..." : "CREAR USUARIO"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <PageHeader
        title="Usuarios y Empleados"
        subtitle="Administre los usuarios que pueden iniciar sesión en GomaExpress."
        right={
          <button
            onClick={abrirNuevoUsuario}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "10px 14px",
              background: C.red,
              border: "none",
              borderRadius: 7,
              cursor: "pointer",
              color: C.white,
              fontWeight: 800,
              fontSize: 11,
            }}
          >
            <UserRoundPlus size={15} />
            NUEVO USUARIO
          </button>
        }
      />

      <div
        className="gx-screen-pad"
        style={{
          padding: 32,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {mensaje && !mostrarNuevo && (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: mensaje.tipo === "exito" ? C.greenBg : C.redBg,
            }}
          >
            <span
              style={{
                fontWeight: 700,
                fontSize: 11,
                color: mensaje.tipo === "exito" ? C.green : C.red,
              }}
            >
              {mensaje.texto}
            </span>
          </div>
        )}

        <div
          className="gx-dashboard-metrics"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 14,
          }}
        >
          {[
            ["USUARIOS ACTIVOS", totalActivos],
            ["CAJEROS ACTIVOS", totalCajeros],
            ["ADMINISTRADORES", totalAdmins],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                ...cardStyle,
                padding: 18,
                border: `1px solid ${C.border}`,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, color: C.sub }}>
                {label}
              </div>
              <div
                style={{
                  marginTop: 7,
                  fontFamily: "Gabarito, sans-serif",
                  fontWeight: 900,
                  fontSize: 26,
                  color: C.ink,
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>

        <div
          className="gx-card-mobile"
          style={{
            ...cardStyle,
            padding: 20,
            border: `1px solid ${C.border}`,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "space-between",
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div
              style={{
                flex: "1 1 300px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: 10,
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: 8,
              }}
            >
              <Search size={15} color={C.sub} />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, correo o rol..."
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  fontSize: 12,
                  color: C.ink,
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {[
                ["todos", "Todos"],
                ["activos", "Activos"],
                ["inactivos", "Inactivos"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setFiltroEstado(value)}
                  style={{
                    padding: "8px 11px",
                    borderRadius: 7,
                    cursor: "pointer",
                    background: filtroEstado === value ? C.red : C.bg,
                    color: filtroEstado === value ? C.white : C.ink,
                    border:
                      filtroEstado === value
                        ? `1px solid ${C.red}`
                        : `1px solid ${C.border}`,
                    fontWeight: 700,
                    fontSize: 10,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 20, fontSize: 11, color: C.sub }}>
              Cargando usuarios...
            </div>
          ) : (
            <div className="gx-table-scroll" style={{ overflowX: "auto" }}>
              <div style={{ minWidth: 800 }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.3fr 1.5fr 110px 100px 130px 120px",
                    gap: 8,
                    padding: 11,
                    background: C.ink,
                    borderRadius: 6,
                  }}
                >
                  {["NOMBRE", "CORREO", "ROL", "ESTADO", "CREADO", "ACCIÓN"].map((h) => (
                    <span
                      key={h}
                      style={{
                        fontWeight: 800,
                        fontSize: 9,
                        color: C.white,
                      }}
                    >
                      {h}
                    </span>
                  ))}
                </div>

                {filtrados.length === 0 && (
                  <div style={{ padding: 18, fontSize: 11, color: C.sub }}>
                    No hay usuarios que coincidan con el filtro.
                  </div>
                )}

                {filtrados.map((e) => {
                  const esPropio = e.id === perfilActual?.id;

                  return (
                    <div
                      key={e.id}
                      className="gx-service-row gx-user-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.3fr 1.5fr 110px 100px 130px 120px",
                        gap: 8,
                        padding: "12px 11px",
                        borderBottom: `1px solid ${C.border}`,
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div className="gx-user-name" style={{ fontWeight: 800, fontSize: 13, color: C.ink }}>
                          {e.nombre}{esPropio ? " (Tú)" : ""}
                        </div>
                        <div style={{ marginTop: 3, fontSize: 8, color: C.sub }}>
                          ID empleado: {e.id}
                        </div>
                      </div>

                      <span className="gx-user-email" style={{ fontSize: 12, color: C.ink }}>
                        {e.email || "—"}
                      </span>

                      <span
                        style={{
                          width: "fit-content",
                          padding: "4px 8px",
                          borderRadius: 5,
                          background: e.rol === "administrador" ? C.orangeBg : C.bg,
                          color: e.rol === "administrador" ? C.orange : C.ink,
                          fontWeight: 800,
                          fontSize: 9,
                        }}
                      >
                        {e.rol === "administrador" ? "Administrador" : "Cajero"}
                      </span>

                      <span
                        style={{
                          width: "fit-content",
                          padding: "4px 8px",
                          borderRadius: 5,
                          background: e.activo ? C.greenBg : C.redBg,
                          color: e.activo ? C.green : C.red,
                          fontWeight: 800,
                          fontSize: 9,
                        }}
                      >
                        {e.activo ? "Activo" : "Inactivo"}
                      </span>

                      <span style={{ fontSize: 9, color: C.sub }}>
                        {e.creado_en ? new Date(e.creado_en).toLocaleDateString("es-DO") : "—"}
                      </span>

                      <button
                        onClick={() => cambiarEstado(e)}
                        disabled={cambiandoId === e.id || (esPropio && e.activo)}
                        style={{
                          padding: "7px 9px",
                          borderRadius: 6,
                          cursor:
                            cambiandoId === e.id || (esPropio && e.activo)
                              ? "not-allowed"
                              : "pointer",
                          border: `1px solid ${e.activo ? C.red : C.green}`,
                          background: e.activo ? C.redBg : C.greenBg,
                          color: e.activo ? C.red : C.green,
                          fontWeight: 800,
                          fontSize: 8,
                          opacity:
                            cambiandoId === e.id || (esPropio && e.activo)
                              ? 0.55
                              : 1,
                        }}
                      >
                        {cambiandoId === e.id
                          ? "GUARDANDO..."
                          : e.activo
                          ? "DESACTIVAR"
                          : "REACTIVAR"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
