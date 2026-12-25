/**
 * Smoothly animates a cloned product card (or image) flying along an arc
 * into the visible Navbar cart icon, then pops the cart icon on landing.
 */
export function flyToCart(sourceEl) {
  if (!sourceEl || typeof window === "undefined") return;

  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const targets = Array.from(document.querySelectorAll('[data-cart-target="true"]'));
  const targetEl = targets.find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });

  if (!targetEl) return;

  if (prefersReduced) {
    targetEl.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.18)" },
        { transform: "scale(1)" },
      ],
      { duration: 240, easing: "ease-out" }
    );
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const dstRect = targetEl.getBoundingClientRect();
  if (srcRect.width === 0 || srcRect.height === 0) return;

  const srcCx = srcRect.left + srcRect.width / 2;
  const srcCy = srcRect.top + srcRect.height / 2;
  const dstCx = dstRect.left + dstRect.width / 2;
  const dstCy = dstRect.top + dstRect.height / 2;

  const dx = dstCx - srcCx;
  const dy = dstCy - srcCy;

  const clone = sourceEl.cloneNode(true);
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));

  Object.assign(clone.style, {
    position: "fixed",
    left: `${srcRect.left}px`,
    top: `${srcRect.top}px`,
    width: `${srcRect.width}px`,
    height: `${srcRect.height}px`,
    margin: "0",
    zIndex: "9999",
    pointerEvents: "none",
    transformOrigin: "center center",
    willChange: "transform, opacity",
    borderRadius: "12px",
    overflow: "hidden",
    backgroundColor: "#ffffff",
  });

  document.body.appendChild(clone);

  const liftY = Math.min(dy * 0.14 - 20, -20);
  const midY = dy * 0.58 - 26;

  const anim = clone.animate(
    [
      {
        transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)",
        opacity: 1,
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.14)",
      },
      {
        transform: `translate3d(${(dx * 0.15).toFixed(1)}px, ${liftY.toFixed(1)}px, 0) scale(0.84) rotate(-3deg)`,
        opacity: 0.96,
        boxShadow: "0 24px 48px rgba(0, 0, 0, 0.24)",
        offset: 0.24,
      },
      {
        transform: `translate3d(${(dx * 0.68).toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(0.38) rotate(4deg)`,
        opacity: 0.82,
        boxShadow: "0 16px 32px rgba(0, 0, 0, 0.18)",
        offset: 0.68,
      },
      {
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.14) rotate(8deg)`,
        opacity: 0.12,
        boxShadow: "0 4px 10px rgba(0, 0, 0, 0.1)",
      },
    ],
    {
      duration: 640,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "forwards",
    }
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clone.remove();
    targetEl.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.28)" },
        { transform: "scale(0.92)" },
        { transform: "scale(1.08)" },
        { transform: "scale(1)" },
      ],
      { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
  };

  anim.onfinish = cleanup;
  anim.oncancel = () => {
    if (!cleaned) {
      cleaned = true;
      clone.remove();
    }
  };
  window.setTimeout(cleanup, 720);
}
