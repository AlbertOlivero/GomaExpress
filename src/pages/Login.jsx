import { useState } from "react";
import { supabase } from "../supabaseClient";
import { C, inputStyle, labelStyle } from "../styles/theme";

export function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function iniciarSesion(e) {
    e?.preventDefault();

    if (!email.trim() || !password) {
      setError("Correo y contraseña son obligatorios.");
      return;
    }

    setCargando(true);
    setError("");

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (authError || !data?.user) {
      setError("Correo o contraseña incorrectos.");
      setCargando(false);
      return;
    }

    const { data: perfil, error: perfilError } = await supabase
      .rpc("mi_perfil");

    const empleado = Array.isArray(perfil) ? perfil[0] : perfil;

    if (perfilError || !empleado) {
      await supabase.auth.signOut();
      setError("Este usuario no tiene un perfil de empleado asociado.");
      setCargando(false);
      return;
    }

    if (!empleado.activo) {
      await supabase.auth.signOut();
      setError("Este usuario está inactivo. Contacte al administrador.");
      setCargando(false);
      return;
    }

    onLogin({
      session: data.session,
      user: data.user,
      perfil: empleado,
    });

    setCargando(false);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#F3F3F3",
        padding: 20,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <form
        onSubmit={iniciarSesion}
        style={{
          width: "100%",
          maxWidth: 420,
          background: C.white,
          borderRadius: 16,
          boxShadow: "0 18px 50px rgba(0,0,0,.10)",
          padding: 30,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              background: C.red,
              display: "grid",
              placeItems: "center",
              color: C.white,
              fontWeight: 900,
              fontSize: 22,
            }}
          >
            ×
          </div>
          <div>
            <div
              style={{
                fontFamily: "Gabarito, sans-serif",
                fontWeight: 900,
                fontSize: 22,
                color: C.ink,
              }}
            >
              GOMAEXPRESS
            </div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: C.red,
                letterSpacing: 0.6,
              }}
            >
              EXPRESS SERVICE
            </div>
          </div>
        </div>

        <div>
          <div
            style={{
              fontFamily: "Gabarito, sans-serif",
              fontWeight: 800,
              fontSize: 24,
              color: C.ink,
            }}
          >
            Iniciar sesión
          </div>
          <div style={{ marginTop: 5, fontSize: 12, color: C.sub }}>
            Ingresa con el usuario asignado por el administrador.
          </div>
        </div>

        <div>
          <label style={labelStyle()}>Correo electrónico *</label>
          <input
            className="gx-login-input"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="usuario@gomaexpress.com"
            style={{ ...inputStyle(), background: "#FFFFFF", color: C.ink, colorScheme: "light" }}
          />
        </div>

        <div>
          <label style={labelStyle()}>Contraseña *</label>
          <input
            className="gx-login-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{ ...inputStyle(), background: "#FFFFFF", color: C.ink, colorScheme: "light" }}
          />
        </div>

        {error && (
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
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={cargando}
          style={{
            minHeight: 44,
            border: "none",
            borderRadius: 8,
            background: C.red,
            color: C.white,
            cursor: cargando ? "default" : "pointer",
            fontWeight: 800,
            fontSize: 12,
            opacity: cargando ? 0.65 : 1,
          }}
        >
          {cargando ? "INICIANDO..." : "INICIAR SESIÓN"}
        </button>
      </form>
    </div>
  );
}

export function LoadingAuthScreen() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: C.bg,
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div style={{ fontWeight: 900, fontSize: 20, color: C.ink }}>
          GOMAEXPRESS
        </div>
        <div style={{ marginTop: 8, fontSize: 11, color: C.sub }}>
          Verificando sesión...
        </div>
      </div>
    </div>
  );
}
