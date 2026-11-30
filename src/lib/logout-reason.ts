const KEY = "mahory-logout-reason";

/** Guarda por qué la app cerró la sesión sola, para mostrarlo en la pantalla de inicio de sesión. */
export function setLogoutReason(reason: string) {
  try {
    sessionStorage.setItem(KEY, `${new Date().toLocaleTimeString("es-CO")} · ${reason}`);
  } catch {
    // almacenamiento no disponible
  }
  console.warn("[Mahory] Sesión cerrada automáticamente:", reason);
}

/** Lee y borra el motivo (se muestra una sola vez). */
export function takeLogoutReason(): string | null {
  try {
    const value = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return value;
  } catch {
    return null;
  }
}
