import React, { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import video from '../../assets/preview.mp4';

gsap.registerPlugin(ScrollTrigger);

const REVEAL_AT = 4.6;                    // момент появления основного текста
const OVERLAY_START_AT = 0.68;            // с какого процента видео начинать проявлять overlay (68%)
const OVERLAY_MAX_OPACITY = 0.75;         // максимальная непрозрачность (можно менять)
const NAV_LINKS = ['Découvrir', 'Valeurs', 'Contact'];

const FLAVORS = ['Chocolat', 'Pistache', 'Fraise des bois', 'Vanille de Madagascar', 'Caramel beurre salé', 'Noisette'];

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Petit effet "decrypt" à la Framer/Awwwards sur le survol des liens
function scrambleText(el: HTMLElement) {
  const original = el.dataset.text || el.textContent || '';
  const totalFrames = 12;
  let frame = 0;
  const prevInterval = (el as HTMLElement & { _scrambleInterval?: ReturnType<typeof setInterval> })._scrambleInterval;
  if (prevInterval) clearInterval(prevInterval);

  const interval = setInterval(() => {
    frame += 1;
    const revealCount = Math.floor((frame / totalFrames) * original.length);
    el.textContent = original
      .split('')
      .map((ch, i) => {
        if (ch === ' ') return ' ';
        if (i < revealCount) return ch;
        return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      })
      .join('');
    if (frame >= totalFrames) {
      el.textContent = original;
      clearInterval(interval);
    }
  }, 32);

  (el as HTMLElement & { _scrambleInterval?: ReturnType<typeof setInterval> })._scrambleInterval = interval;
}

export const Hero: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);     // ← Новый ref
  const revealedRef = useRef(false);

  // ---- Новые refs для доп. эффектов ----
  const preloaderRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const tintRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vid = videoRef.current;
    const overlay = overlayRef.current;
    const tint = tintRef.current;

    // ---- Rideau de préchargement (le premier grand "changement" que voit l'œil) ----
    if (preloaderRef.current && !reduceMotion) {
      gsap.timeline()
        .to('.bb-preloader-logo', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.1)
        .to('.bb-preloader-logo', { opacity: 0, duration: 0.3, ease: 'power2.in' }, 1.05)
        .to(preloaderRef.current, { yPercent: -100, duration: 1, ease: 'power4.inOut' }, 1.1)
        .set(preloaderRef.current, { display: 'none' });
    } else if (preloaderRef.current) {
      gsap.set(preloaderRef.current, { display: 'none' });
    }

    // ---- Header entrance ----
    gsap.timeline({ delay: 0.15 })
      .to('.bb-logo', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .fromTo('.bb-nav-link',
        { opacity: 0, y: -12 },
        { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 },
      0.15);

    // Ken Burns
    if (!reduceMotion) {
      gsap.to('.bb-video', {
        scale: 1.08,
        duration: 12,
        ease: 'power1.out'
      });
    }

    // ---- Main content reveal ----
    const reveal = gsap.timeline({ paused: true });
    reveal
      .to('.bb-eyebrow', { opacity: 1, duration: 0.6, ease: 'power2.out' })
      .to('.bb-marquee', { opacity: 1, duration: 0.7, ease: 'power2.out' }, '<')
      .to('.bb-headline-row', {
        clipPath: 'inset(0 0 0% 0)',
        filter: 'blur(0px)',
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.14,
      }, '-=0.25')
      .to('.bb-subcopy', { opacity: 1, duration: 0.8, ease: 'power2.out' }, '-=0.6')
      .to('.bb-actions', { opacity: 1, duration: 0.8, ease: 'power2.out' }, '-=0.55')
      .fromTo('.bb-seal',
        { opacity: 0, scale: 0.85 },
        { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.6)' },
      '-=0.7')
      .to('.bb-scroll-cue', { opacity: 1, duration: 0.6, ease: 'power2.out' }, '-=0.3');

    const fireReveal = () => {
      if (revealedRef.current) return;
      revealedRef.current = true;
      reveal.play();
    };

    // Video timing
    if (vid) {
      let fallback: ReturnType<typeof setTimeout> | null = null;

      const onTimeUpdate = () => {
        const { currentTime, duration } = vid;
        if (!duration) return;

        // Основной reveal текста
        if (currentTime >= REVEAL_AT) {
          fireReveal();
        }

        // === Затемнение overlay ближе к концу ===
        if (overlay) {
          const progress = currentTime / duration;

          if (progress >= OVERLAY_START_AT) {
            const overlayProgress = Math.min(
              (progress - OVERLAY_START_AT) / (1 - OVERLAY_START_AT),
              1
            );
            
            gsap.to(overlay, {
              opacity: OVERLAY_MAX_OPACITY * overlayProgress,
              duration: 0.15,
              ease: 'power1.out',
              overwrite: true
            });
          }
        }

        // === Teinte ambiante qui évolue avec l'humeur du plan ===
        // Paris (bleu-nuit) → reveal rose → sirop chocolat (chaud)
        if (tint) {
          const p = currentTime / duration;
          let targetColor = '#1c2a33';
          if (p >= 0.66) targetColor = '#6B3A22';
          else if (p >= 0.32) targetColor = '#E07E9E';

          gsap.to(tint, {
            backgroundColor: targetColor,
            opacity: 0.12 + p * 0.22,
            duration: 0.6,
            ease: 'power1.out',
            overwrite: 'auto',
          });
        }
      };

      vid.addEventListener('timeupdate', onTimeUpdate);
      fallback = setTimeout(fireReveal, (REVEAL_AT + 1.2) * 1000);

      return () => {
        vid.removeEventListener('timeupdate', onTimeUpdate);
        clearTimeout(fallback);
      };
    } else {
      fireReveal();
    }

    // Header scroll
    ScrollTrigger.create({
      start: 'top -80',
      onUpdate: (self) => {
        headerRef.current?.classList.toggle('is-scrolled', self.scroll() > 80);
      },
    });

    // Parallax
    if (!reduceMotion) {
      gsap.to('.bb-content, .bb-seal', {
        y: -60,
        opacity: 0.35,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // Magnetic CTA
    const btn = ctaRef.current;
    if (btn && !reduceMotion) {
      const strength = 0.35;
      const onMove = (e: MouseEvent) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
        gsap.to(btn, { x, y, duration: 0.4, ease: 'power2.out' });
      };

      const onLeave = () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      };

      btn.addEventListener('mousemove', onMove);
      btn.addEventListener('mouseleave', onLeave);

      return () => {
        btn.removeEventListener('mousemove', onMove);
        btn.removeEventListener('mouseleave', onLeave);
      };
    }

    // ---- Curseur magnétique custom (mix-blend-difference, grossit sur les liens) ----
    const cursor = cursorRef.current;
    const root = rootRef.current;
    if (cursor && root && window.matchMedia('(pointer: fine)').matches && !reduceMotion) {
      const quickX = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3.out' });
      const quickY = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3.out' });

      const onCursorMove = (e: MouseEvent) => {
        quickX(e.clientX);
        quickY(e.clientY);
      };

      const onOver = (e: MouseEvent) => {
        const target = (e.target as HTMLElement)?.closest('.bb-nav-link, .bb-btn-primary, .bb-btn-ghost, .bb-seal');
        if (target) cursor.classList.add('is-active');
      };
      const onOut = (e: MouseEvent) => {
        const target = (e.target as HTMLElement)?.closest('.bb-nav-link, .bb-btn-primary, .bb-btn-ghost, .bb-seal');
        if (target) cursor.classList.remove('is-active');
      };

      window.addEventListener('mousemove', onCursorMove);
      root.addEventListener('mouseover', onOver);
      root.addEventListener('mouseout', onOut);

      return () => {
        window.removeEventListener('mousemove', onCursorMove);
        root.removeEventListener('mouseover', onOver);
        root.removeEventListener('mouseout', onOut);
      };
    }
  }, { scope: rootRef });

  // ---- Bloom de transition en scrollant + tilt 3D au mouvement de la souris ----
  useGSAP(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    if (circleRef.current) {
      gsap.to(circleRef.current, {
        scale: 30,
        opacity: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    const root = rootRef.current;
    if (root && window.matchMedia('(pointer: fine)').matches) {
      const quickRotX = gsap.quickTo('.bb-content', 'rotationX', { duration: 0.6, ease: 'power2.out' });
      const quickRotY = gsap.quickTo('.bb-content', 'rotationY', { duration: 0.6, ease: 'power2.out' });
      const quickSealX = gsap.quickTo('.bb-seal', 'rotationX', { duration: 0.6, ease: 'power2.out' });
      const quickSealY = gsap.quickTo('.bb-seal', 'rotationY', { duration: 0.6, ease: 'power2.out' });

      const onTilt = (e: MouseEvent) => {
        const { innerWidth, innerHeight } = window;
        const px = (e.clientX / innerWidth - 0.5) * 2;
        const py = (e.clientY / innerHeight - 0.5) * 2;
        quickRotX(py * -3);
        quickRotY(px * 3);
        quickSealX(py * -6);
        quickSealY(px * 6);
      };
      const onLeaveTilt = () => {
        quickRotX(0); quickRotY(0); quickSealX(0); quickSealY(0);
      };

      root.addEventListener('mousemove', onTilt);
      root.addEventListener('mouseleave', onLeaveTilt);

      return () => {
        root.removeEventListener('mousemove', onTilt);
        root.removeEventListener('mouseleave', onLeaveTilt);
      };
    }
  }, { scope: rootRef });

  return (
    <div className="bb-hero relative" ref={rootRef}>
      <div className="bb-preloader" ref={preloaderRef} aria-hidden="true">
        <span className="bb-preloader-logo">Bambino</span>
      </div>

      <div className="bb-cursor" ref={cursorRef} aria-hidden="true" />

      <header className="bb-header" ref={headerRef}>
        <div className="bb-logo">
          <span className="bb-logo-mark">Bambino</span>
          <span className="bb-logo-tag">Maison Glacière</span>
        </div>
        <nav className="bb-nav" aria-label="Navigation principale">
          {NAV_LINKS.map((label: string) => (
            <a
              key={label}
              href="#"
              className="bb-nav-link"
              data-text={label}
              onMouseEnter={(e) => scrambleText(e.currentTarget)}
            >
              {label}
            </a>
          ))}
          <a
            href="#commander"
            className="bb-nav-link bb-cta"
            data-text="Commander"
            onMouseEnter={(e) => scrambleText(e.currentTarget)}
          >
            Commander
          </a>
        </nav>
      </header>

      {/* Overlay с управлением через GSAP */}
      <div 
        ref={overlayRef}
        className="overlayer bg-black/30 w-screen h-screen absolute inset-0 z-10 pointer-events-none"
        style={{ opacity: 0 }}
      />

      <main>
        <div className="bb-video-wrap">
          <video
            ref={videoRef}
            className="bb-video"
            src={video}
            autoPlay
            muted
            
            playsInline
          />
          <div className="bb-tint" ref={tintRef} />
          <div className="bb-scrim-top" />
          <div className="bb-scrim-bottom" />
          <div className="bb-grain" />
        </div>

        <div className="bb-marquee">
          <div className="bb-marquee-track">
            {[...FLAVORS, ...FLAVORS].map((flavor, i) => (
              <span key={`${flavor}-${i}`}>{flavor} <em>·</em></span>
            ))}
          </div>
        </div>

        <div className="bb-content mt-50 z-20 relative">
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

        <div className="bb-seal z-20" aria-hidden="true">
          {/* seal content */}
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

        <div className="bb-scroll-cue z-20">
          <div className="bb-scroll-line" />
          <span>Défiler</span>
        </div>

        <div className="bb-circle-reveal" ref={circleRef} aria-hidden="true" />
      </main>
    </div>
  );
};

export default Hero;