/* ============================================================
   Happy Birthday, Moon — Interactive 3D Orbit & Ambient Engine
   Edit captions & photo paths inside MEMORIES below.
   ============================================================ */

const MEMORIES = [
  {
    chapter: "01 / 04",
    src: "assets/1.jpg.jpeg",
    fallbackSrc: "assets/1.jpg",
    alt: "Birthday memory 1 for Moon",
    caption:
      "Some people arrive quietly and suddenly the whole night knows how to glow. Happy birthday, Moon.",
  },
  {
    chapter: "02 / 04",
    src: "assets/2.jpg.jpeg",
    fallbackSrc: "assets/2.jpg",
    alt: "Birthday memory 2 for Moon",
    caption:
      "A little softer, a little brighter — every ordinary moment feels cinematic when you're in it.",
  },
  {
    chapter: "03 / 04",
    src: "assets/3.jpg.jpeg",
    fallbackSrc: "assets/3.jpg",
    alt: "Birthday memory 3 for Moon",
    caption:
      "Here's to slow evenings, unforced laughter, and a year that treats you as gently as you deserve.",
  },
  {
    chapter: "04 / 04",
    src: "assets/4.jpg.jpeg",
    fallbackSrc: "assets/4.jpg",
    alt: "Birthday memory 4 for Moon",
    caption:
      "Keep your orbit, keep your light. May every season ahead pull the warmest things closer to you.",
  },
];

(() => {
  "use strict";

  const root = document.documentElement;
  const stage = document.getElementById("stage");
  const tiltLayer = document.getElementById("tilt-layer");
  const ring = document.getElementById("ring");
  const hint = document.getElementById("hint");

  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const lightboxFrame = document.getElementById("lightbox-frame");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxChapter = document.getElementById("lightbox-chapter");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  const particleBurst = document.getElementById("particle-burst");

  const musicToggle = document.getElementById("music-toggle");
  const musicLabel = document.getElementById("music-label");
  const bgAudio = document.getElementById("bg-music");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ------------------------------------------------------------
     1. Helper: Graceful Image Loader (supports .jpg & .jpg.jpeg)
     ------------------------------------------------------------ */
  function attachImageWithFallback(imgEl, memory, onReady) {
    let triedFallback = false;

    const handleLoad = () => {
      if (onReady) onReady(imgEl.currentSrc || imgEl.src);
    };

    const handleError = () => {
      if (!triedFallback && memory.fallbackSrc) {
        triedFallback = true;
        imgEl.src = memory.fallbackSrc;
      }
    };

    imgEl.addEventListener("load", handleLoad, { once: false });
    imgEl.addEventListener("error", handleError, { once: false });
    imgEl.src = memory.src;
    imgEl.alt = memory.alt;
  }

  /* ------------------------------------------------------------
     2. Build 3D Orbital Cards
     ------------------------------------------------------------ */
  const cardCount = MEMORIES.length;
  const angleStep = 360 / cardCount;
  const cards = [];

  MEMORIES.forEach((memory, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "memory-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("aria-label", `Open memory ${memory.chapter}`);
    card.dataset.index = String(index);

    const shimmer = document.createElement("div");
    shimmer.className = "card-shimmer";
    shimmer.setAttribute("aria-hidden", "true");

    const img = document.createElement("img");
    img.className = "memory-img";
    img.draggable = false;
    img.decoding = "async";

    const glassEdge = document.createElement("div");
    glassEdge.className = "card-glass-edge";
    glassEdge.setAttribute("aria-hidden", "true");

    const indexTag = document.createElement("span");
    indexTag.className = "card-index";
    indexTag.textContent = String(index + 1).padStart(2, "0");

    const shade = document.createElement("div");
    shade.className = "card-shade";
    shade.setAttribute("aria-hidden", "true");

    card.append(shimmer, img, glassEdge, indexTag, shade);
    ring.appendChild(card);

    const record = {
      el: card,
      img,
      shade,
      baseAngle: index * angleStep,
      resolvedSrc: memory.src,
    };
    cards.push(record);

    attachImageWithFallback(img, memory, (loadedSrc) => {
      card.classList.add("is-loaded");
      record.resolvedSrc = loadedSrc;
    });
  });

  /* ------------------------------------------------------------
     3. Responsive 3D Sizing (crisp on 360px–430px phones & desktop)
     ------------------------------------------------------------ */
  let orbitRadius = 170;

  function updateDimensions() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let cardW;
    let cardH;

    if (vw < 390) {
      cardW = Math.round(vw * 0.46);
      orbitRadius = Math.round(vw * 0.34);
    } else if (vw < 520) {
      cardW = Math.round(Math.min(208, vw * 0.47));
      orbitRadius = Math.round(Math.min(182, vw * 0.38));
    } else if (vw < 900) {
      cardW = Math.round(Math.min(232, vw * 0.34));
      orbitRadius = Math.round(Math.min(238, vw * 0.32));
    } else {
      cardW = 242;
      orbitRadius = 290;
    }

    // Keep portrait ratio ~0.7 and cap against short screens
    cardH = Math.round(cardW * 1.42);
    const maxCardH = Math.round(vh * 0.46);
    if (cardH > maxCardH && maxCardH > 180) {
      cardH = maxCardH;
      cardW = Math.round(cardH / 1.42);
    }

    const perspective = Math.round(Math.max(880, Math.min(1380, vw * 2.2 + 460)));

    root.style.setProperty("--card-width", `${cardW}px`);
    root.style.setProperty("--card-height", `${cardH}px`);
    root.style.setProperty("--orbit-radius", `${orbitRadius}px`);
    root.style.setProperty("--perspective", `${perspective}px`);

    cards.forEach((c) => {
      c.el.style.transform = `rotateY(${c.baseAngle}deg) translateZ(${orbitRadius}px)`;
    });
  }

  updateDimensions();
  window.addEventListener("resize", updateDimensions, { passive: true });

  /* ------------------------------------------------------------
     4. Smooth 60fps 3D Orbit, Touch Inertia & Desktop Tilt Parallax
     ------------------------------------------------------------ */
  let rotationY = 0;
  let velocityY = 0;
  let isDragging = false;
  let hasInteracted = false;
  let isLightboxOpen = false;
  let activePointerId = null;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let lastPointerX = 0;
  let lastPointerTime = 0;
  let dragDistance = 0;
  let dragTargetCard = null;
  let autoResumeAt = 0;

  // Desktop tilt parallax targets
  let tiltX = 0;
  let tiltY = 0;
  let targetTiltX = -4.5; // gentle cinematic pitch so the back ring peeks subtly
  let targetTiltY = 0;

  const AUTO_SPEED = prefersReducedMotion ? 0 : 0.085; // degrees per frame (~5.1 deg/sec)
  const FRICTION = 0.94;
  const DRAG_SENSITIVITY = 0.34;
  const CLICK_THRESHOLD = 9;

  function dismissHint() {
    if (!hasInteracted) {
      hasInteracted = true;
      hint.classList.add("is-hidden");
    }
  }

  // Touch events for silky native mobile swipe
  stage.addEventListener(
    "touchstart",
    (e) => {
      if (isLightboxOpen || e.touches.length !== 1) return;
      const t = e.touches[0];
      isDragging = true;
      stage.classList.add("is-dragging");
      pointerStartX = t.clientX;
      pointerStartY = t.clientY;
      lastPointerX = t.clientX;
      lastPointerTime = performance.now();
      dragDistance = 0;
      velocityY = 0;
      dragTargetCard = e.target.closest(".memory-card");
    },
    { passive: true }
  );

  stage.addEventListener(
    "touchmove",
    (e) => {
      if (!isDragging || isLightboxOpen || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - lastPointerX;
      const now = performance.now();
      const dt = Math.max(8, now - lastPointerTime);

      dragDistance += Math.hypot(dx, t.clientY - pointerStartY);
      pointerStartY = t.clientY;

      const deltaAngle = dx * DRAG_SENSITIVITY;
      rotationY += deltaAngle;

      // Exponential smoothing for velocity estimate
      const instantVel = (deltaAngle / dt) * 16.6667;
      velocityY = velocityY * 0.45 + instantVel * 0.55;

      lastPointerX = t.clientX;
      lastPointerTime = now;

      if (dragDistance > 12) {
        dismissHint();
      }
    },
    { passive: true }
  );

  stage.addEventListener(
    "touchend",
    () => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      autoResumeAt = performance.now() + 2600;

      // Cap throw velocity so momentum stays silky & graceful
      velocityY = Math.max(-7.5, Math.min(7.5, velocityY));

      if (dragDistance < CLICK_THRESHOLD && dragTargetCard && !isLightboxOpen) {
        const idx = Number(dragTargetCard.dataset.index);
        openLightbox(idx, dragTargetCard);
      }
      dragTargetCard = null;
    },
    { passive: true }
  );

  // Mouse drag & click (desktop)
  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" || isLightboxOpen || e.button !== 0) return;
    isDragging = true;
    activePointerId = e.pointerId;
    stage.classList.add("is-dragging");
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerTime = performance.now();
    dragDistance = 0;
    velocityY = 0;
    dragTargetCard = e.target.closest(".memory-card");
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;

    // Subtle desktop tilt parallax
    if (!isLightboxOpen) {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetTiltY = nx * 5.2;
      targetTiltX = -4.5 - ny * 4.2;
    }

    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastPointerX;
    const now = performance.now();
    const dt = Math.max(8, now - lastPointerTime);

    dragDistance += Math.hypot(dx, e.clientY - pointerStartY);
    pointerStartY = e.clientY;

    const deltaAngle = dx * DRAG_SENSITIVITY;
    rotationY += deltaAngle;

    const instantVel = (deltaAngle / dt) * 16.6667;
    velocityY = velocityY * 0.45 + instantVel * 0.55;

    lastPointerX = e.clientX;
    lastPointerTime = now;

    if (dragDistance > 12) {
      dismissHint();
    }
  });

  function endMouseDrag(e) {
    if (!isDragging || e.pointerType === "touch") return;
    isDragging = false;
    stage.classList.remove("is-dragging");
    if (activePointerId !== null) {
      try {
        stage.releasePointerCapture(activePointerId);
      } catch {
        // Ignore if capture was already released
      }
      activePointerId = null;
    }
    autoResumeAt = performance.now() + 2600;
    velocityY = Math.max(-7.5, Math.min(7.5, velocityY));

    if (dragDistance < CLICK_THRESHOLD && dragTargetCard && !isLightboxOpen) {
      const idx = Number(dragTargetCard.dataset.index);
      openLightbox(idx, dragTargetCard);
    }
    dragTargetCard = null;
  }

  stage.addEventListener("pointerup", endMouseDrag);
  stage.addEventListener("pointercancel", endMouseDrag);

  window.addEventListener("pointerleave", () => {
    targetTiltX = -4.5;
    targetTiltY = 0;
  });

  // Keyboard accessibility for cards
  ring.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const cardEl = e.target.closest(".memory-card");
      if (cardEl && !isLightboxOpen) {
        e.preventDefault();
        openLightbox(Number(cardEl.dataset.index), cardEl);
      }
    }
  });

  // Gentle depth cueing & main render loop
  let lastFrameTime = performance.now();

  function tick(now) {
    const dtFactor = Math.min(2.2, Math.max(0.4, (now - lastFrameTime) / 16.6667));
    lastFrameTime = now;

    if (!isDragging && !isLightboxOpen) {
      if (Math.abs(velocityY) > 0.01) {
        rotationY += velocityY * dtFactor;
        velocityY *= Math.pow(FRICTION, dtFactor);
      } else {
        velocityY = 0;
        if (now >= autoResumeAt) {
          rotationY += AUTO_SPEED * dtFactor;
        }
      }
    }

    // Smoothly lerp tilt parallax
    tiltX += (targetTiltX - tiltX) * Math.min(1, 0.07 * dtFactor);
    tiltY += (targetTiltY - tiltY) * Math.min(1, 0.07 * dtFactor);

    tiltLayer.style.transform = `rotateX(${tiltX.toFixed(3)}deg) rotateY(${tiltY.toFixed(3)}deg)`;
    ring.style.transform = `rotateY(${rotationY.toFixed(3)}deg)`;

    // Update per-card depth shading so front card glows & rear cards recede delicately
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const rad = ((c.baseAngle + rotationY) * Math.PI) / 180;
      const depth = (Math.cos(rad) + 1) * 0.5; // 1 = front, 0 = back
      const shadeOpacity = (1 - depth) * 0.52;
      const cardOpacity = 0.62 + depth * 0.38;
      c.shade.style.opacity = shadeOpacity.toFixed(3);
      c.el.style.opacity = cardOpacity.toFixed(3);
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  /* ------------------------------------------------------------
     5. Ambient Moonlight Dust / Soft Bokeh Canvas
     ------------------------------------------------------------ */
  const dustCanvas = document.getElementById("dust-canvas");
  const dCtx = dustCanvas.getContext("2d", { alpha: true });

  const dustParticles = [];
  const DUST_COLORS = [
    "244, 244, 252", // silver
    "206, 194, 244", // moonlight lavender
    "236, 198, 212", // dusty blush
  ];

  function resizeDustCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    dustCanvas.width = Math.floor(w * dpr);
    dustCanvas.height = Math.floor(h * dpr);
    dustCanvas.style.width = `${w}px`;
    dustCanvas.style.height = `${h}px`;
    dCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = w < 520 ? 28 : 42;
    dustParticles.length = 0;
    for (let i = 0; i < targetCount; i++) {
      const isBokeh = Math.random() < 0.22;
      dustParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: isBokeh ? 1.8 + Math.random() * 2.4 : 0.6 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.08 - Math.random() * 0.18,
        baseAlpha: isBokeh ? 0.08 + Math.random() * 0.1 : 0.16 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.014,
        color: DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)],
        isBokeh,
      });
    }
  }

  resizeDustCanvas();
  window.addEventListener("resize", resizeDustCanvas, { passive: true });

  function renderDust() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    dCtx.clearRect(0, 0, w, h);

    for (let i = 0; i < dustParticles.length; i++) {
      const p = dustParticles[i];
      if (!prefersReducedMotion) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += p.twinkleSpeed;
      }

      if (p.y < -12) {
        p.y = h + 12;
        p.x = Math.random() * w;
      }
      if (p.x < -12) p.x = w + 12;
      if (p.x > w + 12) p.x = -12;

      const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
      const alpha = p.baseAlpha * twinkle;

      if (p.isBokeh) {
        const grad = dCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.8);
        grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
        grad.addColorStop(1, `rgba(${p.color}, 0)`);
        dCtx.fillStyle = grad;
        dCtx.beginPath();
        dCtx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
        dCtx.fill();
      } else {
        dCtx.fillStyle = `rgba(${p.color}, ${alpha})`;
        dCtx.beginPath();
        dCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        dCtx.fill();
      }
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(renderDust);
    }
  }

  renderDust();

  /* ------------------------------------------------------------
     6. Photo Focus / Zoom Lightbox + Subtle Heart/Sparkle Burst
     ------------------------------------------------------------ */
  let activeCardEl = null;
  let closeTimer = null;

  function spawnHeartAndSparkleBurst(cx, cy) {
    if (prefersReducedMotion) return;
    particleBurst.innerHTML = "";

    const total = 12;
    const heartSvg =
      '<svg viewBox="0 0 18 18" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15s-5.2-3.3-6.6-6.2C1.2 6.2 2.9 3.6 5.6 4c1.4.2 2.5 1.1 3.4 2.2C9.9 5.1 11 4.2 12.4 4c2.7-.4 4.4 2.2 3.2 4.8C14.2 11.7 9 15 9 15Z"/></svg>';
    const sparkleSvg =
      '<svg viewBox="0 0 18 18" width="100%" height="100%" fill="currentColor"><path d="M9 2l1.1 5.9L16 9l-5.9 1.1L9 16l-1.1-5.9L2 9l5.9-1.1L9 2z"/></svg>';

    for (let i = 0; i < total; i++) {
      const el = document.createElement("span");
      el.className = "burst-particle";

      const isHeart = i % 2 === 0;
      const size = isHeart ? 11 + Math.random() * 8 : 7 + Math.random() * 6;
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.45;
      const radiusStart = 76 + Math.random() * 54;
      const distance = 58 + Math.random() * 72;

      const startX = cx + Math.cos(angle) * radiusStart;
      const startY = cy + Math.sin(angle) * (radiusStart * 1.15);
      const endX = startX + Math.cos(angle) * distance;
      const endY = startY + Math.sin(angle) * distance - (28 + Math.random() * 34);

      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.color = isHeart
        ? i % 4 === 0
          ? "rgba(232, 194, 207, 0.72)"
          : "rgba(244, 224, 232, 0.58)"
        : "rgba(218, 208, 246, 0.72)";
      el.innerHTML = isHeart ? heartSvg : sparkleSvg;
      particleBurst.appendChild(el);

      const duration = 1200 + Math.random() * 750;
      const delay = Math.random() * 140;
      const rotateEnd = (Math.random() - 0.5) * 34;

      const anim = el.animate(
        [
          {
            transform: `translate3d(${startX}px, ${startY}px, 0) scale(0.35) rotate(0deg)`,
            opacity: 0,
          },
          {
            transform: `translate3d(${(startX + endX) * 0.5}px, ${
              (startY + endY) * 0.5
            }px, 0) scale(1) rotate(${rotateEnd * 0.5}deg)`,
            opacity: 0.85,
            offset: 0.28,
          },
          {
            transform: `translate3d(${endX}px, ${endY}px, 0) scale(0.6) rotate(${rotateEnd}deg)`,
            opacity: 0,
          },
        ],
        {
          duration,
          delay,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );

      anim.onfinish = () => el.remove();
    }
  }

  function openLightbox(index, sourceCard) {
    if (isLightboxOpen) return;
    clearTimeout(closeTimer);
    dismissHint();

    const memory = MEMORIES[index];
    const cardRecord = cards[index];
    isLightboxOpen = true;
    activeCardEl = sourceCard;
    velocityY = 0;

    lightboxChapter.textContent = memory.chapter;
    lightboxCaption.textContent = memory.caption;
    lightboxFrame.classList.remove("is-loaded");

    const srcToUse = cardRecord.resolvedSrc || memory.src;
    let lightboxTriedFallback = false;
    lightboxImg.onload = () => lightboxFrame.classList.add("is-loaded");
    lightboxImg.onerror = () => {
      if (!lightboxTriedFallback && memory.fallbackSrc) {
        lightboxTriedFallback = true;
        lightboxImg.src = memory.fallbackSrc;
      }
    };
    lightboxImg.src = srcToUse;
    lightboxImg.alt = memory.alt;
    if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
      lightboxFrame.classList.add("is-loaded");
    }

    // Measure origin for FLIP-like glide to center
    const originRect = sourceCard.getBoundingClientRect();
    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;

    lightbox.classList.remove("is-closing");
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("lightbox-open");

    // Animate frame gliding softly from tapped card into center
    requestAnimationFrame(() => {
      const targetRect = lightboxFrame.getBoundingClientRect();
      const targetCx = targetRect.left + targetRect.width / 2 || window.innerWidth / 2;
      const targetCy = targetRect.top + targetRect.height / 2 || window.innerHeight * 0.42;

      const dx = originCx - targetCx;
      const dy = originCy - targetCy;
      const scaleStart = Math.max(0.45, Math.min(0.85, originRect.width / (targetRect.width || 280)));

      lightboxFrame.style.transition = "none";
      lightboxFrame.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scaleStart})`;
      lightboxFrame.style.opacity = "0";

      requestAnimationFrame(() => {
        lightboxFrame.style.transition =
          "transform 0.62s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.42s ease";
        lightboxFrame.style.transform = "translate3d(0, 0, 0) scale(1)";
        lightboxFrame.style.opacity = "1";

        // Trigger delicate floating hearts/sparkles around the centered frame
        spawnHeartAndSparkleBurst(targetCx, targetCy);
      });
    });

    lightboxClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!isLightboxOpen) return;
    isLightboxOpen = false;
    lightbox.classList.add("is-closing");
    document.body.classList.remove("lightbox-open");
    lightbox.setAttribute("aria-hidden", "true");

    lightboxFrame.style.transition =
      "transform 0.38s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.32s ease";
    lightboxFrame.style.transform = "translate3d(0, 12px, 0) scale(0.9)";
    lightboxFrame.style.opacity = "0";

    autoResumeAt = performance.now() + 900;

    closeTimer = setTimeout(() => {
      lightbox.classList.remove("is-open", "is-closing");
      particleBurst.innerHTML = "";
      if (activeCardEl) {
        activeCardEl.focus({ preventScroll: true });
        activeCardEl = null;
      }
    }, 390);
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isLightboxOpen) {
      closeLightbox();
    }
  });

  /* ------------------------------------------------------------
     7. Ambient Music Player (assets/music.mp3 + Web Audio Fallback)
     ------------------------------------------------------------ */
  let isPlaying = false;
  let audioMode = null; // "file" | "synth"
  let audioCtx = null;
  let masterGain = null;
  let synthTimer = null;
  let chordStep = 0;

  // Soft nocturnal felt-piano / music-box progression (Fmaj7 -> Dm9 -> Bbmaj7 -> Cadd9)
  const CHORD_LOOP = [
    { bass: 174.61, notes: [261.63, 329.63, 392.0, 440.0], sparkle: [659.25, 523.25] }, // Fmaj7
    { bass: 146.83, notes: [261.63, 329.63, 349.23, 440.0], sparkle: [587.33, 523.25] }, // Dm9
    { bass: 116.54, notes: [233.08, 293.66, 349.23, 440.0], sparkle: [523.25, 659.25] }, // Bbmaj7
    { bass: 130.81, notes: [261.63, 293.66, 329.63, 392.0], sparkle: [587.33, 523.25] }, // Cadd9
  ];

  function ensureSynth() {
    if (audioCtx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    // Gentle low-pass filter for warm lo-fi intimacy
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1650;
    filter.Q.value = 0.6;

    // Subtle dreamy stereo delay echo
    const delay = audioCtx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.28;
    const wetGain = audioCtx.createGain();
    wetGain.gain.value = 0.24;

    filter.connect(masterGain);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    audioCtx._filterNode = filter;
  }

  function playSoftTone(freq, startTime, duration, volume, type = "sine") {
    if (!audioCtx || !audioCtx._filterNode) return;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(volume, startTime + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(audioCtx._filterNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
  }

  function scheduleChord() {
    if (!audioCtx || !isPlaying || audioMode !== "synth") return;
    const now = audioCtx.currentTime;
    const chord = CHORD_LOOP[chordStep % CHORD_LOOP.length];
    chordStep += 1;

    // Warm root pad
    playSoftTone(chord.bass, now, 3.8, 0.14, "sine");
    playSoftTone(chord.bass * 2, now + 0.05, 3.2, 0.05, "triangle");

    // Rolled felt-piano / music-box chord
    chord.notes.forEach((freq, i) => {
      playSoftTone(freq, now + 0.12 + i * 0.16, 2.9, 0.072, "sine");
      playSoftTone(freq * 2, now + 0.12 + i * 0.16, 1.35, 0.015, "triangle");
    });

    // Delicate high music-box sparkle notes
    chord.sparkle.forEach((freq, i) => {
      playSoftTone(freq, now + 1.35 + i * 0.95, 1.9, 0.042, "sine");
    });
  }

  function startSynth() {
    ensureSynth();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    audioMode = "synth";
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.32, now + 0.8);

    scheduleChord();
    clearInterval(synthTimer);
    synthTimer = setInterval(scheduleChord, 3400);
  }

  function stopSynth() {
    clearInterval(synthTimer);
    synthTimer = null;
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    }
  }

  function setMusicUI(playing) {
    isPlaying = playing;
    musicToggle.classList.toggle("is-playing", playing);
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.setAttribute(
      "aria-label",
      playing ? "Pause ambient music" : "Play ambient birthday music"
    );
    musicLabel.textContent = playing ? "Pause" : "Play Music";
  }

  async function toggleMusic() {
    if (isPlaying) {
      setMusicUI(false);
      if (audioMode === "file") {
        bgAudio.pause();
      } else if (audioMode === "synth") {
        stopSynth();
      }
      return;
    }

    setMusicUI(true);

    // Try local assets/music.mp3 first; fall back cleanly to Web Audio music-box loop
    if (audioMode === "synth") {
      startSynth();
      return;
    }

    // Pre-unlock AudioContext synchronously inside the user gesture (critical for iOS Safari)
    ensureSynth();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    try {
      bgAudio.volume = 0.55;
      await bgAudio.play();
      audioMode = "file";
    } catch {
      // assets/music.mp3 missing or unplayable -> seamless Web Audio API fallback
      startSynth();
    }
  }

  bgAudio.addEventListener("error", () => {
    if (isPlaying && audioMode !== "synth") {
      startSynth();
    }
  });

  musicToggle.addEventListener("click", toggleMusic);
})();
