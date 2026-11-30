/**
 * Ajusta la hoja al tamaño de una tirilla antes de imprimir: el ancho del rollo (58 u 80 mm) y
 * el largo justo del contenido. Sin esto el navegador usa una hoja carta/A4 y el recibo sale
 * como una página (o un PDF tamaño carta) en vez de una tirilla.
 *
 * Espera a que carguen las imágenes (el logo) para que salgan impresas y el largo sea exacto.
 */
export function printAsRoll(win: Window, widthMm: 58 | 80) {
  const doc = win.document;
  const images = Array.from(doc.images);
  const loaded = Promise.all(
    images.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }),
    ),
  );
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 3000));

  void Promise.race([loaded, timeout]).then(() => {
    const contentPx = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight);
    // 96 px = 1 pulgada = 25,4 mm. Se deja un pequeño margen para el corte.
    const heightMm = Math.ceil((contentPx * 25.4) / 96) + 8;
    const style = doc.createElement("style");
    style.textContent = `
      @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
      @media print {
        html, body { width: ${widthMm}mm; margin: 0; }
        body { padding: 2mm 3mm; }
      }
    `;
    doc.head.appendChild(style);
    win.focus();
    win.print();
  });
}
