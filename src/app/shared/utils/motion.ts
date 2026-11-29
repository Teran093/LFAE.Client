type Gsap = typeof import('gsap').gsap;

/**
 * The home hero's crown drift: `target` moves down (30 % of its height by default) slower than
 * the page while `trigger` scrolls away, which gives a header depth. Call it inside injectGsap().
 */
export function driftOnScroll(gsap: Gsap, target: string, trigger: string, yPercent = 30): void {
  gsap.to(target, {
    yPercent,
    ease: 'none',
    scrollTrigger: { trigger, start: 'top top', end: 'bottom top', scrub: true },
  });
}
