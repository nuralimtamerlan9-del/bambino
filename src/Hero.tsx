import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import video from '../../assets/preview.mp4';
import './Hero.css';

gsap.registerPlugin(ScrollTrigger);

// Timestamp (in seconds) where the video's pink reveal / ice cream moment
// begins — the hero copy pays off exactly when this hits. Adjust to match
// your final edit if the cut point moves.
const REVEAL_AT = 4.6;

const NAV_LINKS = ['Collections', 'Boutiques', 'Savoir-faire', 'Contact'];

export const Hero: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const revealedRef = useRef(false);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // ---- Header entrance (independent of video) ----
      gsap.timeline({ delay: 0.15 })
        .to('.bb-logo', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0)
        .fromTo('.bb-nav-link', { opacity: 0, y: -12 }, {
          opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08,
        }, 0.15);

      // ---- Subtle Ken Burns settle on the video ----
      if (!reduceMotion) {
        gsap.to('.bb-video', { scale: 1, duration: 9, ease: 'power1.out' });
      }

      // ---- Main content reveal timeline (paused, played on cue) ----
      const reveal = gsap.timeline({ paused: true });
      reveal
        .to('.bb-eyebrow', { opacity: 1, duration: 0.6, ease: 'power2.out' })
        .to('.bb-headline-row', {
          clipPath: 'inset(0 0 0% 0)',
          filter: 'blur(0px)',
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.14,
        }, '-=0.25')
        .to('.bb-subcopy', { opacity: 1, duration: 0.8, ease: 'power2.out' }, '-=0.6')
        .to('.bb-actions', { opacity: 1, duration: 0.8, ease: 'power2.out' }, '-=0.55')
        .fromTo('.bb-seal', { opacity: 0, scale: 0.85 }, {
          opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.6)',
        }, '-=0.7')
        .to('.bb-scroll-cue', { opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.3');

      const fireReveal = () => {
        if (revealedRef.current) return;
        revealedRef.current = true;
        reveal.play();
      };

      const vid = videoRef.current;
      if (vid) {
        const onTime = () => {
          if (vid.currentTime >= REVEAL_AT) fireReveal();
        };
        vid.addEventListener('timeupdate', onTime);
        // Safety net: fires the reveal even if autoplay is blocked or
        // metadata never reaches REVEAL_AT (e.g. paused tab on load).
        const fallback = window.setTimeout(fireReveal, (REVEAL_AT + 1.2) * 1000);
        ctx.add(() => {
          vid.removeEventListener('timeupdate', onTime);
          window.clearTimeout(fallback);
        });
      } else {
        fireReveal();
      }

      // ---- Header state on scroll ----
      ScrollTrigger.create({
        start: 'top -80',
        onUpdate: (self) => {
          headerRef.current?.classList.toggle('is-scrolled', self.scroll() > 80);
        },
      });

      // ---- Gentle parallax as the hero scrolls away ----
      if (!reduceMotion) {
        gsap.to('.bb-content, .bb-seal', {
          y: -60,
          opacity: 0.4,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
        gsap.to('.bb-video', {
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // ---- Magnetic CTA ----
      const btn = ctaRef.current;
      if (btn && !reduceMotion) {
        const strength = 0.35;
        const onMove = (e: MouseEvent) => {
          const rect = btn.getBoundingClientRect();
          const x = e.clientX - (rect.left + rect.width / 2);
          const y = e.clientY - (rect.top + rect.height / 2);
          gsap.to(btn, { x: x * strength, y: y * strength, duration: 0.4, ease: 'power2.out' });
        };
        const onLeave = () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
        };
        btn.addEventListener('mousemove', onMove);
        btn.addEventListener('mouseleave', onLeave);
        ctx.add(() => {
          btn.removeEventListener('mousemove', onMove);
          btn.removeEventListener('mouseleave', onLeave);
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="bb-hero" ref={rootRef}>
      <header className="bb-header" ref={headerRef}>
        <div className="bb-logo">
          <span className="bb-logo-mark">Bambino</span>
          <span className="bb-logo-tag">Maison Glacière</span>
        </div>

        <nav className="bb-nav" aria-label="Navigation principale">
          {NAV_LINKS.map((label) => (
            <a key={label} href="#" className="bb-nav-link">{label}</a>
          ))}
          <a href="#commander" className="bb-nav-link bb-cta">Commander</a>
        </nav>
      </header>

      <main>
        <div className="bb-video-wrap">
          <video
            ref={videoRef}
            className="bb-video"
            src={video}
            autoPlay
            muted
            loop
            playsInline
          />
          <div className="bb-scrim-top" />
          <div className="bb-scrim-bottom" />
          <div className="bb-grain" />
        </div>

        <div className="bb-content">
          <div className="bb-eyebrow">
            <span className="bb-eyebrow-dot" />
            <span>Depuis les rues de Paris</span>
          </div>

          <h1 className="bb-headline">
            <div className="bb-headline-row"><span>Un plaisir sculpté</span></div>
            <div className="bb-headline-row"><span>dans la <em>douceur</em>.</span></div>
          </h1>

          <p className="bb-subcopy">
            Glaces artisanales et sirop de chocolat coulant, composés avec des
            ingrédients d'exception — l'art glacier, réinventé pour les
            gourmets exigeants.
          </p>

          <div className="bb-actions">
            <button ref={ctaRef} className="bb-btn-primary" type="button">
              Découvrir la carte
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button className="bb-btn-ghost" type="button">Notre histoire</button>
          </div>
        </div>

        <div className="bb-seal" aria-hidden="true">
          <svg className="bb-seal-spin" viewBox="0 0 120 120">
            <defs>
              <path id="bb-seal-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
            </defs>
            <text fill="#C9A15A" fontSize="9.4" letterSpacing="3.2">
              <textPath href="#bb-seal-path" startOffset="0%">
                MAISON BAMBINO • GLACE ARTISANALE • PARIS •
              </textPath>
            </text>
          </svg>
          <div className="bb-seal-core">
            <svg viewBox="0 0 24 24" fill="none" stroke="#F3A9BE" strokeWidth="1.4">
              <path d="M12 3c2.5 0 4 2 4 4.2 0 1-.3 1.8-.8 2.6M12 3c-2.5 0-4 2-4 4.2 0 1 .3 1.8.8 2.6M8 9.8c-2.2.4-3.8 2.1-3.8 4.3C4.2 17.4 7.5 20 12 20s7.8-2.6 7.8-5.9c0-2.2-1.6-3.9-3.8-4.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <div className="bb-scroll-cue">
          <div className="bb-scroll-line" />
          <span>Défiler</span>
        </div>
      </main>
    </div>
  );
};

export default Hero;
