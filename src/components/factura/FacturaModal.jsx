import { Printer, Share2 } from "lucide-react";
import Modal from "../common/Modal";
import { C } from "../../styles/theme";
import FacturaComprobante from "./FacturaComprobante";
import { compartirComprobante, imprimirComprobante } from "./facturaUtils";

export default function FacturaModal({ factura, onClose, onNuevaFactura }) {
  if (!factura) return null;

  return (
    <Modal
      title={`Factura ${factura.numero_factura || ""}`}
      subtitle="Comprobante generado correctamente."
      onClose={onClose}
      width={900}
    >
      <FacturaComprobante factura={factura} />

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", marginTop: 22, paddingTop: 18, borderTop: `1px solid ${C.border}` }}>
        <button
          onClick={() => compartirComprobante(factura)}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 15px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.green }}
        >
          <Share2 size={14} /> COMPARTIR
        </button>
        <button
          onClick={() => imprimirComprobante(factura)}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 15px", background: C.ink, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
        >
          <Printer size={14} /> IMPRIMIR FACTURA
        </button>
        {onNuevaFactura && (
          <button
            onClick={onNuevaFactura}
            style={{ padding: "10px 18px", background: C.red, border: "none", borderRadius: 7, cursor: "pointer", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 11, color: C.white }}
          >
            NUEVA FACTURA
          </button>
        )}
      </div>
    </Modal>
  );
}
