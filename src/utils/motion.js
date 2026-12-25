import gsap from "gsap";

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function isMobile() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 768px)").matches
  );
}

export function isTouch() {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia("(hover: none)").matches || "ontouchstart" in window)
  );
}

// Quality tier: 2 = full, 1 = reduced, 0 = minimal (integrated graphics fallback)
export function detectQualityTier() {
  if (typeof window === "undefined") return 2;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || navigator.deviceMemory === 0 ? navigator.deviceMemory : 8;
  let tier = 2;
  if (isMobile() || cores <= 4 || mem <= 4) tier = 1;
  if (cores <= 2 || (mem && mem <= 2)) tier = 0;
  return tier;
}

// Subtle red cursor follower dot (desktop, fine pointers only)
export function initCursorFollower(el) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    return { destroy() {} };
  }
  const proxy = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const render = () => {
    el.style.transform = `translate3d(${proxy.x}px, ${proxy.y}px, 0) translate(-50%, -50%)`;
  };
  render();
  el.style.opacity = "1";
  const onMove = (e) => {
    gsap.to(proxy, {
      x: e.clientX,
      y: e.clientY,
      duration: 0.55,
      ease: "power3.out",
      overwrite: true,
      onUpdate: render,
    });
  };
  window.addEventListener("mousemove", onMove, { passive: true });
  return {
    destroy() {
      window.removeEventListener("mousemove", onMove);
      gsap.killTweensOf(proxy);
    },
  };
}
