/**
 * Red de seguridad contra traductores del navegador (Google Translate y similares).
 *
 * El traductor reemplaza el texto de la página por sus propios elementos. Cuando después React
 * quiere quitar o mover un texto que el traductor ya cambió, el navegador lanza un error
 * ("removeChild"/"insertBefore": el nodo no es hijo de este nodo) y la pantalla se cae.
 * Aquí, si eso pasa, se ignora el movimiento imposible en vez de romper toda la app.
 * Es un arreglo conocido para React; no cambia nada cuando no hay traductor.
 */
if (typeof Node === "function" && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      console.warn("[Mahory] removeChild ignorado (posible traductor del navegador)");
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    this: Node,
    newNode: T,
    referenceNode: Node | null,
  ): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      console.warn("[Mahory] insertBefore ignorado (posible traductor del navegador)");
      return newNode;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}

export {};
