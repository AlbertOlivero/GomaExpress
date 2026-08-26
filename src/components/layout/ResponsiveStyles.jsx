export default function ResponsiveStyles() {
  return (
    <style>{`
      html, body, #root {
        width: 100%;
        min-height: 100%;
        margin: 0;
      }

      * {
        box-sizing: border-box;
      }

      body {
        overflow-x: hidden;
      }

      button,
      input,
      select,
      textarea {
        font: inherit;
      }

      /* --------------------------------------------------
         HOVER / INTERACCIÓN GLOBAL
      -------------------------------------------------- */
      button,
      input,
      select,
      textarea,
      .gx-card-mobile,
      .gx-dashboard-metrics > div,
      .gx-readonly-field {
        transition:
          transform 160ms ease,
          box-shadow 160ms ease,
          border-color 160ms ease,
          background-color 160ms ease,
          color 160ms ease,
          opacity 160ms ease;
      }

      /* Cualquier elemento clickable que use cursor:pointer también recibe hover */
      div[style*="cursor: pointer"],
      span[style*="cursor: pointer"] {
        transition:
          transform 160ms ease,
          box-shadow 160ms ease,
          border-color 160ms ease,
          background-color 160ms ease;
      }

      div[style*="cursor: pointer"]:hover,
      span[style*="cursor: pointer"]:hover {
        transform: translateY(-2px);
        box-shadow: 0 7px 16px rgba(0,0,0,.09);
        border-color: #D32F2F !important;
        background-color: #FFF7F7;
      }

      /* Clientes y Servicios — hover neutro */
      .gx-client-row,
      .gx-service-row {
        transition: transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease, border-color 160ms ease;
      }

      .gx-client-row:hover,
      .gx-service-row:hover {
        background: #F7F7F7 !important;
        border-color: #D0D0D0 !important;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.06);
      }

      /* Filas de Inventario — hover neutro, sin rojo */
      .gx-inventory-row {
        transition: transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
      }

      .gx-inventory-row:hover {
        background: #F7F7F7 !important;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
      }

      /* Listados como Directorio de clientes */
      .gx-client-row:hover,
      .gx-list-row:hover {
        border-color: #D32F2F !important;
        background: #FFF7F7 !important;
        transform: translateX(2px);
      }

      /* Acciones rápidas del dashboard */
      .gx-quick-action:hover {
        border-color: #D32F2F !important;
        transform: translateY(-3px);
        box-shadow: 0 9px 20px rgba(0,0,0,.10) !important;
      }

      .gx-quick-action:hover svg:last-child {
        transform: translateX(3px);
      }

      .gx-quick-action svg {
        transition: transform 160ms ease;
      }

      /* Validation UI */
      .gx-invalid-required,
      .gx-input-error {
        border: 1px solid #D32F2F !important;
        box-shadow: 0 0 0 3px rgba(211,47,47,.09) !important;
        background: #FFF8F8 !important;
      }

      .gx-global-field-error {
        margin-top: 5px;
        color: #D32F2F;
        font-family: Inter, sans-serif;
        font-size: 9px;
        font-weight: 700;
      }

      /* Botones CANCELAR — mismo estilo secundario usado en Facturación */
      .gx-btn-cancel {
        min-height: 38px;
        padding: 9px 16px !important;
        background: #F7F7F7 !important;
        color: #1C1C1C !important;
        border: 1px solid #DEDEDE !important;
        border-radius: 7px !important;
        cursor: pointer !important;
        font-family: Inter, sans-serif !important;
        font-weight: 800 !important;
        font-size: 11px !important;
        opacity: 1 !important;
        transform: none !important;
        box-shadow: none !important;
        filter: none !important;
        transition: none !important;
      }

      /* Sin hover especial para CANCELAR */
      .gx-btn-cancel:not(:disabled):hover {
        background: #F7F7F7 !important;
        color: #1C1C1C !important;
        border-color: #DEDEDE !important;
        transform: none !important;
        box-shadow: none !important;
        filter: none !important;
      }

      .gx-btn-cancel:not(:disabled):active {
        background: #F7F7F7 !important;
        color: #1C1C1C !important;
        transform: none !important;
        box-shadow: none !important;
      }

      .gx-btn-cancel:disabled {
        background: #F5F5F5 !important;
        color: #9E9E9E !important;
        border-color: #D7D7D7 !important;
        opacity: 0.65 !important;
        cursor: not-allowed !important;
      }

      /* CANCELAR en Clientes y Servicios: hover neutro, sin rojo */
      .gx-client-service-cancel {
        min-height: 38px;
        padding: 9px 16px !important;
        background: #F7F7F7 !important;
        color: #1C1C1C !important;
        border: 1px solid #DEDEDE !important;
        border-radius: 7px !important;
        cursor: pointer !important;
        font-family: Inter, sans-serif !important;
        font-weight: 800 !important;
        font-size: 11px !important;
        opacity: 1 !important;
        transition: transform 160ms ease, box-shadow 160ms ease, background-color 160ms ease, border-color 160ms ease !important;
      }

      .gx-client-service-cancel:not(:disabled):hover {
        background: #EFEFEF !important;
        color: #1C1C1C !important;
        border-color: #C8C8C8 !important;
        transform: translateY(-2px) !important;
        box-shadow: 0 6px 14px rgba(0,0,0,0.10) !important;
        filter: none !important;
      }

      .gx-client-service-cancel:not(:disabled):active {
        transform: translateY(0) !important;
        box-shadow: 0 2px 6px rgba(0,0,0,0.08) !important;
      }

      /* LOGIN: fuerza tema claro incluso con contraseñas/correos guardados del navegador */
      .gx-login-input {
        background: #FFFFFF !important;
        color: #1C1C1C !important;
        color-scheme: light !important;
        -webkit-text-fill-color: #1C1C1C !important;
      }

      .gx-login-input:-webkit-autofill,
      .gx-login-input:-webkit-autofill:hover,
      .gx-login-input:-webkit-autofill:focus,
      .gx-login-input:-webkit-autofill:active {
        -webkit-text-fill-color: #1C1C1C !important;
        caret-color: #1C1C1C !important;
        -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        background: #FFFFFF !important;
        background-color: #FFFFFF !important;
        border-color: #DADADA !important;
        color-scheme: light !important;
        transition: background-color 999999s 0s, color 999999s 0s !important;
      }

      .gx-login-input:focus,
      .gx-login-input:-webkit-autofill:focus {
        border-color: #D32F2F !important;
        box-shadow: 0 0 0 3px rgba(211,47,47,.08) !important;
      }

      /* Caja */
      .gx-caja-cancel {
        min-height: 38px;
        padding: 10px 16px !important;
        background: #FFFFFF !important;
        color: #1C1C1C !important;
        border: 1px solid #D6D6D6 !important;
        border-radius: 7px !important;
        cursor: pointer !important;
        font-family: Inter, sans-serif !important;
        font-weight: 800 !important;
        font-size: 11px !important;
        opacity: 1 !important;
      }

      .gx-caja-cancel:not(:disabled):hover {
        background: #F2F2F2 !important;
        border-color: #BDBDBD !important;
        color: #111111 !important;
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(0,0,0,.08);
      }

      .gx-caja-status {
        width: 100%;
        padding: 11px 13px;
        border-radius: 8px;
        font-family: Inter, sans-serif;
        font-size: 11px;
        font-weight: 700;
      }

      .gx-caja-status-ok { background: #E8F5E9; color: #2E7D32; border: 1px solid #C8E6C9; }
      .gx-caja-status-warn { background: #FFF3E0; color: #E65100; border: 1px solid #FFE0B2; }
      .gx-caja-status-error { background: #FFEBEE; color: #C62828; border: 1px solid #FFCDD2; }

      .gx-mobile-menu-trigger,
      .gx-mobile-sidebar-backdrop {
        display: none;
      }

      /* Tamaño visual uniforme en módulos operativos */
      .gx-screen-pad {
        font-size: 12px;
      }

      .gx-screen-pad span,
      .gx-screen-pad p,
      .gx-screen-pad label {
        font-size: 11px !important;
      }

      .gx-screen-pad input,
      .gx-screen-pad select,
      .gx-screen-pad textarea {
        font-size: 12px !important;
        min-height: 38px;
      }

      .gx-table-scroll span,
      .gx-table-scroll div {
        font-size: 12px !important;
        line-height: 1.35;
      }

      .gx-table-scroll button {
        font-size: 10px !important;
        min-height: 30px;
      }

      .gx-service-row {
        min-height: 54px;
      }

      /* Usuarios: filas más cómodas para leer */
      .gx-user-row {
        min-height: 62px;
        padding-top: 14px !important;
        padding-bottom: 14px !important;
      }

      .gx-user-name {
        font-size: 13px !important;
      }

      .gx-user-email {
        font-size: 12px !important;
      }

      .gx-history-refresh-btn {
        transition: background-color 160ms ease, border-color 160ms ease,
          transform 160ms ease, box-shadow 160ms ease !important;
      }

      .gx-history-refresh-btn:hover {
        background: #F4F4F4 !important;
        border-color: #CFCFCF !important;
        color: #1C1C1C !important;
        transform: translateY(-1px);
        box-shadow: 0 5px 12px rgba(0,0,0,0.08) !important;
      }

      /* Cerrar sesión: rojo al pasar el mouse */
      .gx-logout-btn {
        transition: background-color 160ms ease, border-color 160ms ease,
          transform 160ms ease, box-shadow 160ms ease !important;
      }

      .gx-logout-btn:hover {
        background: #D32F2F !important;
        border-color: #D32F2F !important;
        color: #FFFFFF !important;
        transform: translateY(-1px);
        box-shadow: 0 5px 12px rgba(211, 47, 47, 0.20);
      }

      button:not(:disabled):hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.12);
        filter: brightness(0.97);
      }

      button:not(:disabled):active {
        transform: translateY(0);
        box-shadow: 0 2px 7px rgba(0, 0, 0, 0.10);
      }

      button:disabled {
        cursor: not-allowed !important;
      }

      input:not(:disabled):hover,
      select:not(:disabled):hover,
      textarea:not(:disabled):hover {
        border-color: #BDBDBD !important;
        box-shadow: 0 0 0 2px rgba(211, 47, 47, 0.04);
      }

      input:focus,
      select:focus,
      textarea:focus {
        border-color: #D32F2F !important;
        box-shadow: 0 0 0 3px rgba(211, 47, 47, 0.10) !important;
      }

      .gx-sidebar-nav button:not(:disabled):hover {
        background: #1C1C1C !important;
        border-color: #2E2E2E !important;
        transform: translateX(2px);
      }

      .gx-card-mobile:hover,
      .gx-dashboard-metrics > div:hover {
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.08) !important;
      }

      .gx-table-scroll > div > div:not(:first-child):hover {
        background-color: #FAFAFA;
      }

      .gx-modal-panel button:not(:disabled):hover {
        filter: brightness(0.95);
      }

      .gx-readonly-field:hover {
        border-color: #CFCFCF !important;
        background: #F1F1F1 !important;
      }

      @media (hover: none) {
        button:not(:disabled):hover,
        .gx-sidebar-nav button:not(:disabled):hover,
        .gx-card-mobile:hover,
        .gx-dashboard-metrics > div:hover {
          transform: none;
          box-shadow: none;
        }
      }

      .gx-app {
        width: 100%;
      }

      .gx-main {
        width: 100%;
      }

      .gx-mobile-scroll {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }

      .gx-mobile-scroll > * {
        min-width: 0;
      }

      .gx-table-scroll {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
      }

      .gx-table-scroll::-webkit-scrollbar,
      .gx-sidebar-nav::-webkit-scrollbar {
        height: 6px;
      }

      .gx-table-scroll::-webkit-scrollbar-thumb,
      .gx-sidebar-nav::-webkit-scrollbar-thumb {
        background: #c8c8c8;
        border-radius: 999px;
      }

      .gx-brand-toggle:hover {
        transform: scale(1.06);
        filter: brightness(1.08);
      }

      .gx-brand-toggle:active {
        transform: scale(0.96);
      }

      .gx-sidebar {
        scrollbar-width: thin;
        scrollbar-color: #3A3A3A transparent;
      }

      .gx-sidebar::-webkit-scrollbar {
        width: 5px;
      }

      .gx-sidebar::-webkit-scrollbar-thumb {
        background: #3A3A3A;
        border-radius: 999px;
      }

      .gx-sidebar-collapsed .gx-sidebar-nav button {
        min-height: 46px;
      }



      @media (max-width: 1100px) {
        .gx-sidebar:not(.gx-sidebar-collapsed) {
          width: 220px !important;
          min-width: 220px !important;
          padding: 16px !important;
        }

        .gx-sidebar-nav button {
          padding: 11px 12px !important;
          gap: 10px !important;
        }

        .gx-page-header {
          padding: 18px 22px !important;
        }

        .gx-screen-pad {
          padding: 22px !important;
        }

        .gx-side-column {
          max-width: 340px !important;
        }
      }

      @media (max-width: 820px) {
        .gx-app {
          flex-direction: row !important;
          min-height: 100dvh !important;
        }

        .gx-sidebar {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          z-index: 900 !important;
          width: min(82vw, 300px) !important;
          min-width: min(82vw, 300px) !important;
          height: 100dvh !important;
          padding: 18px 16px !important;
          gap: 24px !important;
          border-right: 1px solid #2E2E2E !important;
          border-bottom: none !important;
          overflow-y: auto !important;
          transform: translateX(0);
          transition: transform 180ms ease !important;
          box-shadow: 10px 0 30px rgba(0,0,0,.20);
        }

        .gx-sidebar.gx-sidebar-collapsed {
          transform: translateX(-105%) !important;
          width: min(82vw, 300px) !important;
          min-width: min(82vw, 300px) !important;
        }

        .gx-sidebar-nav {
          flex-direction: column !important;
          gap: 7px !important;
          overflow: visible !important;
          padding-bottom: 4px !important;
        }

        .gx-sidebar-nav button {
          flex: 0 0 auto !important;
          width: 100% !important;
          padding: 11px 12px !important;
          gap: 11px !important;
          justify-content: flex-start !important;
          border-radius: 8px !important;
          white-space: nowrap !important;
        }

        .gx-sidebar-nav button span {
          display: inline !important;
          font-size: 13px !important;
        }

        .gx-sidebar-footer {
          display: flex !important;
        }

        .gx-mobile-menu-trigger {
          display: grid !important;
          place-items: center !important;
          position: fixed !important;
          top: 12px !important;
          left: 12px !important;
          z-index: 850 !important;
          width: 44px !important;
          height: 44px !important;
          padding: 0 !important;
          border: none !important;
          border-radius: 999px !important;
          background: #D32F2F !important;
          box-shadow: 0 6px 18px rgba(0,0,0,.18) !important;
          cursor: pointer !important;
        }

        .gx-mobile-sidebar-backdrop {
          display: block !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: 800 !important;
          background: rgba(0,0,0,.38) !important;
        }

        .gx-main {
          width: 100% !important;
          min-width: 0 !important;
        }

        .gx-main {
          min-width: 0 !important;
          overflow-x: hidden !important;
        }

        .gx-page-header {
          padding: 15px 16px !important;
          align-items: flex-start !important;
          gap: 12px !important;
          flex-wrap: wrap !important;
        }

        .gx-page-header > div:first-child {
          min-width: 0 !important;
          flex: 1 1 260px !important;
        }

        .gx-page-header > div:first-child > div:first-child {
          font-size: 20px !important;
          line-height: 1.2 !important;
        }

        .gx-page-header > div:first-child > div:nth-child(2) {
          font-size: 12px !important;
          line-height: 1.4 !important;
        }

        .gx-screen-pad {
          padding: 16px !important;
          gap: 14px !important;
        }

        .gx-responsive-wrap {
          flex-direction: column !important;
          padding: 16px !important;
          gap: 14px !important;
        }

        .gx-side-column {
          width: 100% !important;
          max-width: none !important;
          flex: 1 1 auto !important;
        }

        .gx-wide-column {
          width: 100% !important;
          max-width: none !important;
          flex: 1 1 auto !important;
        }

        .gx-card-mobile {
          width: 100% !important;
          max-width: 100% !important;
        }

        .gx-modal-overlay {
          align-items: flex-end !important;
          padding: 0 !important;
        }

        .gx-modal-panel {
          width: 100% !important;
          max-width: 100% !important;
          max-height: 92vh !important;
          border-radius: 16px 16px 0 0 !important;
        }

        .gx-modal-header {
          position: sticky !important;
          top: 0 !important;
          z-index: 2 !important;
          background: #fff !important;
        }

        .gx-modal-body {
          padding: 16px !important;
        }

        .gx-invoice-actions {
          flex-direction: column !important;
          align-items: stretch !important;
        }

        .gx-invoice-actions > div,
        .gx-invoice-actions button {
          width: 100% !important;
        }

        .gx-payment-totals {
          flex-direction: column !important;
        }

        .gx-payment-totals > div {
          width: 100% !important;
          max-width: none !important;
        }

        .gx-form-grid {
          grid-template-columns: 1fr !important;
        }

        .gx-receipt-grid {
          grid-template-columns: 1fr !important;
        }

        .gx-receipt-table {
          min-width: 680px !important;
        }

        .gx-dashboard-metrics > div {
          flex: 1 1 100% !important;
        }

        .gx-dashboard-row {
          flex-direction: column !important;
        }

        .gx-dashboard-row > div {
          width: 100% !important;
          flex: 1 1 auto !important;
        }
      }

      @media (max-width: 520px) {
        .gx-sidebar {
          padding: 9px 10px !important;
        }

        .gx-sidebar-brand-title {
          font-size: 15px !important;
        }

        .gx-sidebar-brand-subtitle {
          font-size: 9px !important;
        }

        .gx-sidebar-nav button {
          padding: 8px !important;
        }

        .gx-sidebar-nav button span {
          font-size: 11px !important;
        }

        .gx-page-header {
          padding: 13px 12px !important;
        }

        .gx-screen-pad,
        .gx-responsive-wrap {
          padding: 12px !important;
        }

        .gx-screen-pad {
          gap: 12px !important;
        }

        .gx-card-mobile {
          padding: 14px !important;
          border-radius: 10px !important;
        }

        .gx-mobile-button-row {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          width: 100% !important;
        }

        .gx-mobile-button-row > button {
          width: 100% !important;
        }

        .gx-table-scroll {
          margin-left: -2px;
          margin-right: -2px;
        }

        input,
        select,
        textarea {
          font-size: 16px !important;
        }

        button {
          min-height: 40px;
        }
      }
    `}</style>
  );
}
