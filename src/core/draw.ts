/**
 * Dibuja un sprite en (x, y). Por defecto respeta su tamaño original
 * (pixel art 1:1); `w` / `h` permiten escalarlo cuando hace falta.
 * Con `flipX` se espeja horizontalmente: así el arco y el personaje del lado
 * derecho del campo apuntan al rival.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  flipX = false,
  w = image.width,
  h = image.height,
): void {
  if (flipX) {
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(image, 0, 0, w, h);
    ctx.restore();
    return;
  }

  ctx.drawImage(image, x, y, w, h);
}
