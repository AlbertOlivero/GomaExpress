import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "./supabaseClient";

import DashboardScreen from "./pages/Dashboard";
import ReportesScreen from "./pages/Reportes";
import UsuariosScreen from "./pages/Usuarios";
import ServiciosScreen from "./pages/Servicios";
import ClientesScreen from "./pages/Clientes";
import InventarioScreen from "./pages/Inventario";
import CajaScreen from "./pages/Caja";
import FacturasScreen from "./pages/Facturas";
import FacturacionScreen from "./pages/Facturacion";
import { LoginScreen, LoadingAuthScreen } from "./pages/Login";

import { C } from "./styles/theme";
import { validateValue } from "./utils/validators";
import Sidebar, { NAV_ITEMS } from "./components/layout/Sidebar";
import ResponsiveStyles from "./components/layout/ResponsiveStyles";

function validarCamposRequeridosEnScope(scope) {
  if (!scope) return true;

  const fields = Array.from(
    scope.querySelectorAll(
      'input[data-required="true"], select[data-required="true"], textarea[data-required="true"]'
    )
  );

  let firstInvalid = null;

  fields.forEach((field) => {
    const value = String(field.value ?? "").trim();
    const validation = field.dataset.validation || null;
    const error = validateValue(value, { required: true, validation });

    field.classList.toggle("gx-invalid-required", Boolean(error));

    let msg = field.parentElement?.querySelector(":scope > .gx-global-field-error");
    if (error) {
      if (!msg) {
        msg = document.createElement("div");
        msg.className = "gx-global-field-error";
        field.parentElement?.appendChild(msg);
      }
      msg.textContent = error;
      if (!firstInvalid) firstInvalid = field;
    } else if (msg) {
      msg.remove();
    }
  });

  if (firstInvalid) {
    firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => firstInvalid.focus(), 180);
    return false;
  }

  return true;
}

function handleGlobalValidationCapture(e) {
  const button = e.target.closest("button");
  if (!button || button.disabled) return;

  const text = (button.textContent || "").trim().toUpperCase();
  const shouldValidate =
    text.includes("GUARDAR") ||
    text.includes("REGISTRAR") ||
    text.includes("GENERAR FACTURA") ||
    text.includes("ABRIR CAJA") ||
    text.includes("CONFIRMAR");

  if (!shouldValidate) return;

  const scope =
    button.closest(".gx-modal-panel") ||
    button.closest(".gx-card-mobile") ||
    button.closest(".gx-screen-pad") ||
    document;

  if (!validarCamposRequeridosEnScope(scope)) {
    e.preventDefault();
    e.stopPropagation();
  }
}

export default function GomaExpressApp() {
  const [active, setActive] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => typeof window !== "undefined" && window.innerWidth <= 820);
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [facturaParaRehacer, setFacturaParaRehacer] = useState(null);

  async function cargarPerfil(sessionActual) {
    if (!sessionActual?.user) {
      setSession(null);
      setPerfil(null);
      setAuthLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc("mi_perfil");
    const empleado = Array.isArray(data) ? data[0] : data;

    if (error || !empleado || !empleado.activo) {
      await supabase.auth.signOut();
      setSession(null);
      setPerfil(null);
      setAuthLoading(false);
      return;
    }

    setSession(sessionActual);
    setPerfil(empleado);
    setAuthLoading(false);
  }

  useEffect(() => {
    let mounted = true;

    async function restaurarSesion() {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (currentSession) {
        await cargarPerfil(currentSession);
      } else {
        setAuthLoading(false);
      }
    }

    restaurarSesion();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;

      if (!newSession) {
        setSession(null);
        setPerfil(null);
        setActive("dashboard");
        setAuthLoading(false);
      } else {
        // setTimeout avoids doing additional Supabase calls directly
        // inside the auth callback.
        setTimeout(() => cargarPerfil(newSession), 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    setSession(null);
    setPerfil(null);
    setActive("dashboard");
  }

  function handleLogin(authData) {
    setSession(authData.session);
    setPerfil(authData.perfil);
    setActive("dashboard");
  }

  function rehacerFacturaAnulada(factura) {
    setFacturaParaRehacer(factura);
    setActive("facturacion");
  }

  if (authLoading) {
    return <LoadingAuthScreen />;
  }

  if (!session || !perfil) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const screens = {
    dashboard: <DashboardScreen setActive={setActive} />,
    facturacion: (
      <FacturacionScreen
        perfil={perfil}
        facturaRehacer={facturaParaRehacer}
        onFacturaRehacerAplicada={() => setFacturaParaRehacer(null)}
      />
    ),
    facturas: <FacturasScreen perfil={perfil} onRehacerFactura={rehacerFacturaAnulada} />,
    caja: <CajaScreen perfil={perfil} />,
    inventario: <InventarioScreen perfil={perfil} />,
    servicios: <ServiciosScreen perfil={perfil} />,
    clientes: <ClientesScreen />,
    usuarios: <UsuariosScreen perfilActual={perfil} />,
    reportes: <ReportesScreen />,
  };

  const allowedNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(perfil.rol)
  );

  // Si el rol cambia o intenta abrir una sección no permitida,
  // volvemos al Dashboard.
  const activePermitido = allowedNav.some((item) => item.id === active)
    ? active
    : "dashboard";

  return (
    <div
      className="gx-app"
      onClickCapture={handleGlobalValidationCapture}
      style={{
        display: "flex",
        minHeight: "100vh",
        background: C.bg,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <ResponsiveStyles />

      {sidebarCollapsed && (
        <button
          className="gx-mobile-menu-trigger"
          onClick={() => setSidebarCollapsed(false)}
          aria-label="Mostrar menú"
          title="Mostrar menú"
        >
          <X size={20} color={C.white} strokeWidth={2.5} />
        </button>
      )}

      {!sidebarCollapsed && (
        <div
          className="gx-mobile-sidebar-backdrop"
          onClick={() => setSidebarCollapsed(true)}
        />
      )}

      <Sidebar
        active={activePermitido}
        setActive={setActive}
        perfil={perfil}
        onLogout={cerrarSesion}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <div style={{ flex: 1, minWidth: 0, overflowX: "auto" }}>
        {screens[activePermitido]}
      </div>
    </div>
  );
}
