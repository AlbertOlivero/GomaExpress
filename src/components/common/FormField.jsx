import { C, inputStyle, labelStyle } from "../../styles/theme";
import { aplicarFormatoCampo, validateValue } from "../../utils/validators";

export default function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  validation = null,
  error = "",
  name,
}) {
  const localError =
    error || (value ? validateValue(value, { validation }) : "");

  return (
    <div className="gx-field">
      <label style={labelStyle()}>
        {label}
        {required ? " *" : ""}
      </label>

      <input
        name={name}
        type={type}
        value={value}
        required={required}
        data-required={required ? "true" : undefined}
        data-validation={validation || undefined}
        onChange={(e) =>
          onChange(aplicarFormatoCampo(validation, e.target.value))
        }
        placeholder={placeholder}
        inputMode={
          validation === "telefono" || validation === "cedula"
            ? "numeric"
            : undefined
        }
        maxLength={
          validation === "telefono"
            ? 14
            : validation === "cedula"
            ? 13
            : undefined
        }
        className={localError ? "gx-input-error" : ""}
        style={{
          ...inputStyle(),
          ...(localError
            ? {
                border: `1px solid ${C.red}`,
                boxShadow: "0 0 0 2px rgba(211,47,47,.08)",
              }
            : {}),
        }}
      />

      {localError && (
        <div
          className="gx-field-error"
          style={{
            marginTop: 5,
            fontFamily: "Inter, sans-serif",
            fontSize: 9,
            fontWeight: 700,
            color: C.red,
          }}
        >
          {localError}
        </div>
      )}
    </div>
  );
}
