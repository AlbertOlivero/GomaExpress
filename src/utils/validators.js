export const VALIDATION_RULES = {
  nombre: {
    test: (v) => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]*$/.test(v || ""),
    message: "Caracteres no compatibles. Use solo letras, espacios, guion o apóstrofe.",
  },
  telefono: {
    test: (v) => String(v || "").replace(/\D/g, "").length === 10,
    message: "El teléfono debe contener exactamente 10 dígitos.",
  },
  cedula: {
    test: (v) => String(v || "").replace(/\D/g, "").length === 11,
    message: "La cédula debe contener exactamente 11 dígitos.",
  },
  placa: {
    test: (v) => /^[A-Za-z0-9-]*$/.test(v || ""),
    message: "Caracteres no compatibles. Use solo letras, números y guion.",
  },
  codigo: {
    test: (v) => /^[A-Za-z0-9._/-]*$/.test(v || ""),
    message: "Caracteres no compatibles para este código.",
  },
};

export function validarEmailEstricto(value) {
  const email = String(value || "").trim().toLowerCase();

  if (!email) {
    return { ok: false, mensaje: "El correo electrónico es obligatorio." };
  }

  if (email.length > 254) {
    return { ok: false, mensaje: "El correo electrónico es demasiado largo." };
  }

  // Local part + dominio + TLD realista (2-24 letras).
  const patron =
    /^(?=.{1,64}@)[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

  if (!patron.test(email)) {
    return {
      ok: false,
      mensaje: "Correo no válido. Ejemplo correcto: usuario@dominio.com",
    };
  }

  const [local, dominio] = email.split("@");

  if (
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return {
      ok: false,
      mensaje: "El correo contiene puntos en una posición no válida.",
    };
  }

  const dominiosBloqueados = [
    "example.com",
    "example.org",
    "example.net",
    "test.com",
    "correo.com",
    "email.com",
    "dominio.com",
  ];

  if (dominiosBloqueados.includes(dominio)) {
    return {
      ok: false,
      mensaje: "Usa un correo real; ese dominio no se admite para empleados.",
    };
  }

  return { ok: true, mensaje: "" };
}

export function soloDigitos(value) {
  return String(value ?? "").replace(/\D/g, "");
}

export function formatearTelefonoRD(value) {
  const digits = soloDigitos(value).slice(0, 10);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  }

  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}

export function formatearCedulaRD(value) {
  const digits = soloDigitos(value).slice(0, 11);

  if (digits.length <= 3) return digits;
  if (digits.length <= 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 10)}`;
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 10)}-${digits.slice(10, 11)}`;
}

export function aplicarFormatoCampo(validation, value) {
  if (validation === "telefono") return formatearTelefonoRD(value);
  if (validation === "cedula") return formatearCedulaRD(value);
  return value;
}

export function validateValue(value, { required = false, validation = null } = {}) {
  const raw = String(value ?? "");
  if (required && !raw.trim()) return "Este campo es obligatorio.";
  if (raw && validation && VALIDATION_RULES[validation] && !VALIDATION_RULES[validation].test(raw)) {
    return VALIDATION_RULES[validation].message;
  }
  return "";
}
