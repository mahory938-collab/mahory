import type { StoreInfo } from "@/features/sales/use-store-info";
import type { SaleDetail } from "@/features/sales/use-sales";
import { formatCurrency } from "@/lib/format";
import { printAsRoll } from "@/lib/print-roll";

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  credito: "Crédito",
  nequi: "Nequi",
  daviplata: "Daviplata",
  otro: "Otro",
};

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Espacios normales en vez de los "espacios duros" que usa el formato de moneda y fecha. */
const plain = (value: string) => value.replace(/[  ]/g, " ");
const money = (value: number) => plain(formatCurrency(value));

/**
 * Recibo como texto de ancho fijo (columnas alineadas con espacios). Así se ve ordenado tanto
 * con el driver oficial de la impresora como con el genérico "solo texto", que ignora tablas y
 * estilos. El logo va arriba como imagen (sale con el driver oficial; el genérico lo omite).
 */
export function printReceipt(
  store: StoreInfo | null | undefined,
  sale: SaleDetail,
  widthMm: 58 | 80 = 80,
) {
  const win = window.open("", "_blank", "width=380,height=640");
  if (!win) return;

  // Caracteres por línea: lo que cabe en el rollo con la letra normal de la impresora.
  const W = widthMm === 58 ? 30 : 42;
  const fontPx = widthMm === 58 ? 9 : 9.5;

  const center = (text: string) => {
    const t = text.slice(0, W);
    const left = Math.floor((W - t.length) / 2);
    return " ".repeat(Math.max(0, left)) + t;
  };
  const wrap = (text: string, indent = "") => {
    const words = plain(text).trim().split(/\s+/);
    const lines: string[] = [];
    let line = indent;
    for (const word of words) {
      if ((line + (line.trim() ? " " : "") + word).length > W && line.trim()) {
        lines.push(line);
        line = indent + word;
      } else {
        line += (line.trim() ? " " : "") + word;
      }
    }
    if (line.trim()) lines.push(line);
    return lines;
  };
  const row = (left: string, right: string) => {
    const space = W - left.length - right.length;
    return space >= 1
      ? left + " ".repeat(space) + right
      : `${left}\n${" ".repeat(Math.max(0, W - right.length))}${right}`;
  };
  const line = "-".repeat(W);
  const double = "=".repeat(W);

  const date = plain(
    new Date(sale.created_at).toLocaleString("es-CO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  );

  const out: string[] = [];
  out.push(`<b>${escapeHtml(center((store?.name ?? "Mahory").toUpperCase()))}</b>`);
  if (store?.address) wrap(store.address).forEach((l) => out.push(escapeHtml(center(l.trim()))));
  if (store?.phone) out.push(escapeHtml(center(`Tel: ${store.phone}`)));
  out.push(line);
  out.push(`<b>${escapeHtml(`Venta #${sale.number}`)}</b>`);
  out.push(escapeHtml(`Fecha: ${date}`));
  wrap(`Cliente: ${sale.customer_name?.trim() || "Consumidor final"}`).forEach((l) =>
    out.push(escapeHtml(l)),
  );
  if (sale.cashier_name)
    wrap(`Atendió: ${sale.cashier_name}`).forEach((l) => out.push(escapeHtml(l)));
  if (sale.delivery_type === "domicilio") {
    out.push(`<b>${escapeHtml(center("*** DOMICILIO ***"))}</b>`);
    wrap(`Dirección: ${sale.delivery_address ?? "—"}`).forEach((l) => out.push(escapeHtml(l)));
  }
  out.push(line);
  out.push(escapeHtml(row("PRODUCTO", "VALOR")));
  out.push(line);
  for (const item of sale.items) {
    wrap(item.product_name).forEach((l) => out.push(`<b>${escapeHtml(l)}</b>`));
    out.push(escapeHtml(row(`  ${item.quantity} x ${money(item.unit_price)}`, money(item.total))));
  }
  out.push(line);
  out.push(escapeHtml(row("Subtotal", money(sale.subtotal))));
  if (sale.tax_total > 0) out.push(escapeHtml(row("IVA", money(sale.tax_total))));
  if (sale.discount_total > 0)
    out.push(escapeHtml(row("Descuento", `-${money(sale.discount_total)}`)));
  if (sale.delivery_fee > 0) out.push(escapeHtml(row("Domicilio", money(sale.delivery_fee))));
  out.push(double);
  out.push(`<b>${escapeHtml(row("TOTAL", money(sale.total)))}</b>`);
  out.push(double);
  for (const p of sale.payments) {
    out.push(escapeHtml(row(PAYMENT_LABELS[p.method] ?? p.method, money(p.amount))));
  }
  if (sale.change_amount > 0) out.push(escapeHtml(row("Cambio", money(sale.change_amount))));
  out.push(line);
  if (sale.status === "anulada") out.push(`<b>${escapeHtml(center("*** VENTA ANULADA ***"))}</b>`);
  wrap(store?.receipt_footer ?? "¡Gracias por su compra!").forEach((l) =>
    out.push(escapeHtml(center(l.trim()))),
  );
  out.push("");

  const logoUrl = `${window.location.origin}/logo-mahory.png`;

  win.document.write(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Recibo ${sale.number}</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0 auto; padding: 8px; color: #000; background: #fff; }
      .logo { display: block; width: ${widthMm === 58 ? 20 : 26}mm; max-width: 80%; margin: 0 auto 4px;
              filter: grayscale(1) contrast(1.3); }
      pre { width: max-content; max-width: 100%; margin: 0 auto; font-family: "Courier New", Courier, monospace; font-size: ${fontPx}px;
            line-height: 1.35; color: #000; white-space: pre; }
      b { font-weight: 700; }
    </style>
  </head>
  <body>
    <img class="logo" src="${logoUrl}" alt="" />
    <pre>${out.join("\n")}</pre>
  </body>
</html>`);
  win.document.close();
  printAsRoll(win, widthMm);
}
