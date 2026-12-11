/** A golden orb arcs from `from` into the navbar's Trunk link, then calls onLand. */
export function flyToTrunk(from: HTMLElement, onLand: () => void) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = document.querySelector<HTMLElement>('a[href="/cart"]');
    if (reduced || !target) {
        onLand();
        return;
    }
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const sx = a.left + a.width / 2;
    const sy = a.top + a.height / 2;
    const ex = b.left + b.width / 2;
    const ey = Math.max(24, b.top + b.height / 2);

    const orb = document.createElement("div");
    orb.setAttribute("aria-hidden", "true");
    Object.assign(orb.style, {
        position: "fixed",
        left: "0",
        top: "0",
        width: "14px",
        height: "14px",
        marginLeft: "-7px",
        marginTop: "-7px",
        borderRadius: "9999px",
        background: "radial-gradient(circle,#fff3cf 0%,#f2bb68 55%,rgba(242,187,104,0) 74%)",
        boxShadow: "0 0 16px 6px rgba(242,187,104,.65)",
        pointerEvents: "none",
        zIndex: "60",
    });
    document.body.appendChild(orb);

    const mx = (sx + ex) / 2;
    const my = Math.max(10, Math.min(sy, ey) - 140);
    const anim = orb.animate(
        [
            { transform: `translate(${sx}px, ${sy}px) scale(1)`, opacity: 1 },
            { transform: `translate(${mx}px, ${my}px) scale(1.5)`, opacity: 1, offset: 0.5 },
            { transform: `translate(${ex}px, ${ey}px) scale(0.4)`, opacity: 0.9 },
        ],
        { duration: 720, easing: "cubic-bezier(0.45, 0.05, 0.3, 1)", fill: "forwards" }
    );
    const done = () => {
        orb.remove();
        onLand();
    };
    anim.onfinish = done;
    anim.oncancel = done;
}