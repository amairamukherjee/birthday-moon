/* ============================================================
   Happy Birthday, Moon — Interactive 3-Scene Engine
   ============================================================ */

const PHOTOS = [
  {
    src: "assets/1.jpg.jpeg",
    fallbackSrc: "assets/1.jpg",
    alt: "Memory 1 with Moon",
    label: "memory 01 ♡",
  },
  {
    src: "assets/2.jpg.jpeg",
    fallbackSrc: "assets/2.jpg",
    alt: "Memory 2 with Moon",
    label: "memory 02 ♡",
  },
  {
    src: "assets/3.jpg.jpeg",
    fallbackSrc: "assets/3.jpg",
    alt: "Memory 3 with Moon",
    label: "memory 03 ♡",
  },
  {
    src: "assets/4.jpg.jpeg",
    fallbackSrc: "assets/4.jpg",
    alt: "Memory 4 with Moon",
    label: "memory 04 ♡",
  },
];

(() => {
  "use strict";

  const body = document.body;
  const scene1 = document.getElementById("scene-1");
  const scene2 = document.getElementById("scene-2");
  const scene3 = document.getElementById("scene-3");

  const cakeTrigger = document.getElementById("cake-trigger");
  const cakeWrap = document.getElementById("cake-wrap");
  const cakePrompt = document.getElementById("cake-prompt");
  const burstLayer = document.getElementById("burst-layer");

  const desktopLeft = document.getElementById("desktop-left");
  const desktopRight = document.getElementById("desktop-right");
  const mobileStrip = document.getElementById("mobile-strip");
  const mobileMiniGallery = document.getElementById("mobile-mini-gallery");

  const letterCard = document.getElementById("letter-card");
  const progressFill = document.getElementById("reading-progress-fill");
  const autoScrollBtn = document.getElementById("autoscroll-btn");
  const autoScrollLabel = document.getElementById("autoscroll-label");
  const replayBtn = document.getElementById("replay-btn");

  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lb-prev");
  const lbNext = document.getElementById("lb-next");
  const lbCounter = document.getElementById("lb-counter");

  const musicToggle = document.getElementById("music-toggle");
  const bgAudio = document.getElementById("bg-music");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let currentScene = 1;
  let candlesBlown = false;
  let scene2Timer = null;
  let scene3Timer = null;
  let autoScrollStartTimer = null;

  /* ------------------------------------------------------------
     1. Audio Player ("Chaandni" with seamless .mp3 / .mp3.mp3 fallback)
     ------------------------------------------------------------ */
  let isMusicPlaying = false;
  let triedAudioFallback = false;

  bgAudio.volume = 0.85;

  bgAudio.addEventListener("error", () => {
    if (!triedAudioFallback) {
      triedAudioFallback = true;
      bgAudio.src = "assets/chaandni.mp3";
      if (isMusicPlaying) {
        bgAudio.play().catch(() => {});
      }
    }
  });

  function updateMusicUI(playing) {
    isMusicPlaying = playing;
    musicToggle.classList.toggle("is-playing", playing);
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.setAttribute(
      "aria-label",
      playing ? "Pause Chaandni" : "Play Chaandni"
    );
  }

  function startMusicFromGesture() {
    bgAudio.volume = 0.85;
    const playPromise = bgAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => updateMusicUI(true))
        .catch(() => {
          // If primary filename failed, try fallback once
          if (!triedAudioFallback) {
            triedAudioFallback = true;
            bgAudio.src = "assets/chaandni.mp3";
            bgAudio
              .play()
              .then(() => updateMusicUI(true))
              .catch(() => updateMusicUI(false));
          } else {
            updateMusicUI(false);
          }
        });
    } else {
      updateMusicUI(true);
    }
  }

  musicToggle.addEventListener("click", () => {
    if (isMusicPlaying) {
      bgAudio.pause();
      updateMusicUI(false);
    } else {
      startMusicFromGesture();
    }
  });

  /* ------------------------------------------------------------
     2. Build Polaroid Photo Cards (Desktop Sides, Mobile Strip, 2×2 Grid)
     ------------------------------------------------------------ */
  function attachPhotoWithFallback(img, photo) {
    let tried = false;
    img.addEventListener("error", () => {
      if (!tried && photo.fallbackSrc) {
        tried = true;
        img.src = photo.fallbackSrc;
      }
    });
    img.src = photo.src;
    img.alt = photo.alt;
  }

  function createPolaroidElement(photo, index) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "polaroid";
    btn.setAttribute("aria-label", `Zoom photo ${index + 1}`);

    btn.innerHTML = `
      <svg class="polaroid-bow" aria-hidden="true"><use href="#satin-bow"></use></svg>
      <div class="polaroid-frame">
        <img draggable="false" decoding="async" />
      </div>
      <span class="polaroid-caption">${photo.label}</span>
    `;

    const img = btn.querySelector("img");
    attachPhotoWithFallback(img, photo);

    btn.addEventListener("click", () => openLightbox(index));
    return btn;
  }

  PHOTOS.forEach((photo, index) => {
    // Desktop: 2 left, 2 right
    if (index < 2) {
      desktopLeft.appendChild(createPolaroidElement(photo, index));
    } else {
      desktopRight.appendChild(createPolaroidElement(photo, index));
    }

    // Mobile top swipeable strip
    mobileStrip.appendChild(createPolaroidElement(photo, index));

    // Mobile bottom 2×2 mini gallery
    mobileMiniGallery.appendChild(createPolaroidElement(photo, index));
  });

  /* ------------------------------------------------------------
     3. Lightbox Overlay (Tap any Polaroid to Zoom)
     ------------------------------------------------------------ */
  let activePhotoIndex = 0;

  function renderLightboxPhoto(index) {
    activePhotoIndex = (index + PHOTOS.length) % PHOTOS.length;
    const photo = PHOTOS[activePhotoIndex];
    let tried = false;
    lightboxImg.onerror = () => {
      if (!tried && photo.fallbackSrc) {
        tried = true;
        lightboxImg.src = photo.fallbackSrc;
      }
    };
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.alt;
    lbCounter.textContent = `${activePhotoIndex + 1} / ${PHOTOS.length}`;
  }

  function openLightbox(index) {
    stopAutoScroll();
    renderLightboxPhoto(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    body.classList.add("lightbox-open");
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    body.classList.remove("lightbox-open");
  }

  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightboxClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => renderLightboxPhoto(activePhotoIndex - 1));
  lbNext.addEventListener("click", () => renderLightboxPhoto(activePhotoIndex + 1));

  window.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") renderLightboxPhoto(activePhotoIndex - 1);
    if (e.key === "ArrowRight") renderLightboxPhoto(activePhotoIndex + 1);
  });

  /* ------------------------------------------------------------
     4. Pastel Confetti + Hearts Burst (Triggered on Candle Blow)
     ------------------------------------------------------------ */
  function triggerConfettiBurst(originX, originY) {
    burstLayer.innerHTML = "";
    const colors = [
      "#ff9ec1",
      "#ffd4e5",
      "#ffffff",
      "#f681ab",
      "#ffe6ee",
      "#f8b4cb",
      "#fce3ec",
    ];
    const total = prefersReducedMotion ? 18 : 54;

    for (let i = 0; i < total; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";

      const isHeart = i % 3 === 0;
      const color = colors[i % colors.length];
      const size = isHeart ? 12 + Math.random() * 11 : 7 + Math.random() * 7;

      piece.style.width = `${size}px`;
      piece.style.height = `${isHeart ? size : size * 0.58}px`;

      if (isHeart) {
        piece.style.color = color;
        piece.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-8.9C1.1 8.8 3.2 5.2 7 5.2c2 0 3.6 1.2 5 2.8 1.4-1.6 3-2.8 5-2.8 3.8 0 5.9 3.6 4.5 6.9C19.5 16.4 12 21 12 21Z"/></svg>`;
      } else {
        piece.style.background = color;
        piece.style.borderRadius = i % 2 === 0 ? "50%" : "2px";
        piece.style.boxShadow = "0 2px 6px rgba(200, 90, 130, 0.16)";
      }

      burstLayer.appendChild(piece);

      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.95;
      const speed = 130 + Math.random() * 230;
      const dx = Math.cos(angle) * speed;
      const peakY = Math.sin(angle) * speed - (60 + Math.random() * 60);
      const fallY = peakY + 280 + Math.random() * 180;
      const rot = (Math.random() - 0.5) * 520;
      const duration = 1250 + Math.random() * 950;
      const delay = Math.random() * 110;

      const anim = piece.animate(
        [
          {
            transform: `translate3d(${originX}px, ${originY}px, 0) rotate(0deg) scale(0.4)`,
            opacity: 0,
          },
          {
            transform: `translate3d(${originX + dx * 0.55}px, ${
              originY + peakY
            }px, 0) rotate(${rot * 0.5}deg) scale(1)`,
            opacity: 1,
            offset: 0.36,
          },
          {
            transform: `translate3d(${originX + dx}px, ${
              originY + fallY
            }px, 0) rotate(${rot}deg) scale(0.8)`,
            opacity: 0,
          },
        ],
        {
          duration,
          delay,
          easing: "cubic-bezier(0.22, 0.85, 0.36, 1)",
          fill: "forwards",
        }
      );

      anim.onfinish = () => piece.remove();
    }
  }

  /* ------------------------------------------------------------
     5. Smooth 3-Scene Transitions
     ------------------------------------------------------------ */
  function setBodySceneClass(num) {
    body.classList.remove("scene-active-1", "scene-active-2", "scene-active-3");
    body.classList.add(`scene-active-${num}`);
  }

  function showScene2() {
    if (currentScene === 2) return;
    currentScene = 2;
    setBodySceneClass(2);

    scene1.classList.add("is-leaving");
    scene1.classList.remove("is-active");
    scene1.setAttribute("aria-hidden", "true");

    scene2.classList.remove("is-leaving");
    scene2.classList.add("is-active");
    scene2.setAttribute("aria-hidden", "false");

    clearTimeout(scene3Timer);
    scene3Timer = setTimeout(() => {
      showScene3();
    }, 2200);
  }

  function showScene3() {
    if (currentScene === 3) return;
    clearTimeout(scene3Timer);
    currentScene = 3;
    setBodySceneClass(3);

    scene2.classList.add("is-leaving");
    scene2.classList.remove("is-active");
    scene2.setAttribute("aria-hidden", "true");

    scene3.classList.add("is-active");
    scene3.setAttribute("aria-hidden", "false");

    window.scrollTo({ top: 0, behavior: "instant" });
    updateReadingProgress();

    // Gently start auto-scroll while Chaandni plays (user can pause or scroll anytime)
    clearTimeout(autoScrollStartTimer);
    autoScrollStartTimer = setTimeout(() => {
      if (currentScene === 3 && isMusicPlaying && !prefersReducedMotion) {
        startAutoScroll();
      }
    }, 1500);
  }

  function replayCake() {
    clearTimeout(scene2Timer);
    clearTimeout(scene3Timer);
    clearTimeout(autoScrollStartTimer);
    stopAutoScroll();
    closeLightbox();

    currentScene = 1;
    candlesBlown = false;
    setBodySceneClass(1);

    // Reset cake flames & prompt
    cakeWrap.classList.remove("is-blown");
    cakePrompt.classList.remove("is-blown");
    cakePrompt.textContent = "Make a wish, Moon & tap to blow out the candles 🎀";
    burstLayer.innerHTML = "";

    scene3.classList.remove("is-active");
    scene3.setAttribute("aria-hidden", "true");
    scene2.classList.remove("is-active", "is-leaving");
    scene2.setAttribute("aria-hidden", "true");
    scene1.classList.remove("is-leaving");
    scene1.classList.add("is-active");
    scene1.setAttribute("aria-hidden", "false");

    window.scrollTo({ top: 0, behavior: "instant" });
    progressFill.style.width = "0%";
  }

  // Scene 1: Blow out candles on tap
  cakeTrigger.addEventListener("click", () => {
    if (candlesBlown) return;
    candlesBlown = true;

    // 1. Start Chaandni right inside the user tap gesture (mobile autoplay friendly)
    startMusicFromGesture();

    // 2. Puff out flames with rising smoke
    cakeWrap.classList.add("is-blown");
    cakePrompt.classList.add("is-blown");
    cakePrompt.textContent = "Wish made… Happy Birthday, Moon ♡";

    // 3. Confetti & hearts burst from top of cake
    const rect = cakeWrap.getBoundingClientRect();
    triggerConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.2);

    // 4. Transition smoothly to Scene 2 after ~1.5s
    clearTimeout(scene2Timer);
    scene2Timer = setTimeout(showScene2, 1500);
  });

  // Scene 2: Tap anywhere to jump directly to Scene 3
  scene2.addEventListener("click", () => {
    if (currentScene === 2) {
      showScene3();
    }
  });

  // Scene 3: Replay Cake button
  replayBtn.addEventListener("click", replayCake);

  /* ------------------------------------------------------------
     6. Reading Progress Bar & Gentle Auto-Scroll
     ------------------------------------------------------------ */
  let isAutoScrolling = false;
  let autoScrollRaf = null;
  let lastAutoTime = 0;
  let exactScrollY = 0;
  let programmaticScroll = false;

  function updateReadingProgress() {
    const rect = letterCard.getBoundingClientRect();
    const cardTop = rect.top + window.scrollY;
    const cardHeight = letterCard.offsetHeight;
    const viewportH = window.innerHeight;

    const start = cardTop - viewportH * 0.25;
    const end = cardTop + cardHeight - viewportH * 0.72;
    const progress = end <= start ? 1 : (window.scrollY - start) / (end - start);
    const clamped = Math.max(0, Math.min(1, progress));
    progressFill.style.width = `${(clamped * 100).toFixed(1)}%`;
  }

  function updateAutoScrollUI(active) {
    isAutoScrolling = active;
    autoScrollBtn.classList.toggle("is-active", active);
    autoScrollBtn.setAttribute("aria-pressed", String(active));
    autoScrollLabel.textContent = active ? "Pause scroll" : "Auto-scroll ♡";
  }

  function stopAutoScroll() {
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = null;
    }
    updateAutoScrollUI(false);
  }

  function stepAutoScroll(now) {
    if (!isAutoScrolling || currentScene !== 3) {
      stopAutoScroll();
      return;
    }

    const dt = Math.min(50, Math.max(8, now - lastAutoTime));
    lastAutoTime = now;

    // Gentle comfortable reading speed (~26px/sec)
    const speedPxPerMs = 0.026;
    exactScrollY += speedPxPerMs * dt;

    const maxScroll =
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    if (exactScrollY >= maxScroll - 1) {
      window.scrollTo({ top: maxScroll, behavior: "instant" });
      stopAutoScroll();
      return;
    }

    programmaticScroll = true;
    window.scrollTo({ top: exactScrollY, behavior: "instant" });
    programmaticScroll = false;

    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }

  function startAutoScroll() {
    if (isAutoScrolling || currentScene !== 3) return;
    exactScrollY = window.scrollY;
    lastAutoTime = performance.now();
    updateAutoScrollUI(true);
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }

  autoScrollBtn.addEventListener("click", () => {
    clearTimeout(autoScrollStartTimer);
    if (isAutoScrolling) {
      stopAutoScroll();
    } else {
      startAutoScroll();
    }
  });

  // Pause auto-scroll automatically if user scrolls manually
  window.addEventListener(
    "wheel",
    () => {
      if (isAutoScrolling) stopAutoScroll();
    },
    { passive: true }
  );

  window.addEventListener(
    "touchmove",
    () => {
      if (isAutoScrolling) stopAutoScroll();
    },
    { passive: true }
  );

  window.addEventListener(
    "scroll",
    () => {
      updateReadingProgress();
      if (
        isAutoScrolling &&
        !programmaticScroll &&
        Math.abs(window.scrollY - exactScrollY) > 12
      ) {
        stopAutoScroll();
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", updateReadingProgress, { passive: true });

  /* ------------------------------------------------------------
     7. Ambient Drifting Pastel Hearts & Flower Petals Canvas
     ------------------------------------------------------------ */
  const canvas = document.getElementById("petals-canvas");
  const ctx = canvas.getContext("2d", { alpha: true });

  const particles = [];

  function createParticle(w, h, startAtTop = false) {
    const typeRoll = Math.random();
    const type = typeRoll < 0.45 ? "petal" : typeRoll < 0.8 ? "heart" : "sparkle";
    const colors = ["#ffb9d2", "#ffd5e5", "#f6a0bf", "#ffffff", "#f9c6d8"];
    return {
      type,
      x: Math.random() * w,
      y: startAtTop ? -24 : Math.random() * h,
      size: type === "petal" ? 6 + Math.random() * 6 : type === "heart" ? 6 + Math.random() * 5 : 3 + Math.random() * 3.5,
      vy: 0.25 + Math.random() * 0.42,
      vx: (Math.random() - 0.5) * 0.3,
      swayAmp: 0.35 + Math.random() * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.01 + Math.random() * 0.014,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      alpha: 0.28 + Math.random() * 0.34,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = w < 640 ? 22 : 32;
    particles.length = 0;
    for (let i = 0; i < count; i++) {
      particles.push(createParticle(w, h, false));
    }
  }

  function drawHeart(size) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(
      -size,
      -size * 0.35,
      -size * 0.55,
      -size * 1.15,
      0,
      -size * 0.42
    );
    ctx.bezierCurveTo(
      size * 0.55,
      -size * 1.15,
      size,
      -size * 0.35,
      0,
      size * 0.35
    );
    ctx.fill();
  }

  function drawPetal(size) {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.9, size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSparkle(size) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.quadraticCurveTo(0, 0, 0, size);
    ctx.quadraticCurveTo(0, 0, -size, 0);
    ctx.quadraticCurveTo(0, 0, 0, -size);
    ctx.fill();
  }

  function animateParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!prefersReducedMotion) {
        p.swayPhase += p.swaySpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;
        p.rot += p.rotSpeed;

        if (p.y > h + 28) {
          particles[i] = createParticle(w, h, true);
          continue;
        }
        if (p.x < -28) p.x = w + 24;
        if (p.x > w + 28) p.x = -24;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha =
        p.type === "sparkle"
          ? p.alpha * (0.55 + 0.45 * Math.sin(p.swayPhase * 2))
          : p.alpha;
      ctx.fillStyle = p.color;

      if (p.type === "petal") drawPetal(p.size);
      else if (p.type === "heart") drawHeart(p.size);
      else drawSparkle(p.size);

      ctx.restore();
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(animateParticles);
    }
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });
  animateParticles();
})();
