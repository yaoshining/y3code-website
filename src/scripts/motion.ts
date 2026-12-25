import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const media = gsap.matchMedia();

media.add('(prefers-reduced-motion: no-preference)', () => {
  const entrance = (trigger: string, children: string) => {
    gsap.from(children, {
      scrollTrigger: { trigger, start: 'top 94%', once: true },
      y: 18, opacity: .45, duration: .65, stagger: .075, ease: 'power3.out',
      clearProps: 'transform,opacity', immediateRender: false,
    });
  };
  entrance('.connect-copy', '.connect-copy > *');
  entrance('.about', '.about > *');
  entrance('#download', '#download .section-title, #download .message, #download .platform');
  entrance('.support-copy', '.support-copy > *');
  gsap.from('.disk i, .feature .led span', {
    scaleX: .16, stagger: .07, ease: 'power2.out', duration: .8, immediateRender: false,
    scrollTrigger: { trigger: '.disk', start: 'top 90%', once: true },
  });
});

media.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.fromTo('.scene img', { yPercent: 2.2, scale: 1.035 }, {
    yPercent: -1.4, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '#connect', start: 'top bottom', end: 'bottom top', scrub: .6 },
  });
  const heart = document.querySelector('.art .heart');
  if (heart) gsap.fromTo(heart, { yPercent: 6, rotation: -4 }, {
    yPercent: -4, rotation: 1, ease: 'none',
    scrollTrigger: { trigger: '#support', start: 'top bottom', end: 'clamp(bottom center)', scrub: .6 },
  });
});
