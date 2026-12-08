// ==========================================================================
// DingTalk Ground-Truth Motion & Micro-Interaction Engine
// ==========================================================================
document.documentElement.classList.add("js-motion");

document.addEventListener("DOMContentLoaded", () => {
  // 1. Sticky Header Subtle Shadow on Scroll
  const header = document.querySelector(".sc-header");
  if (header) {
    const onHeaderScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 18);
    onHeaderScroll();
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
  }

  // 2. Character-by-Character Wave Title Splitter ([data-reveal-title])
  // Normalizes HTML indentation whitespace so multi-line templates never inject extra spaces!
  const splitCharacters = (root) => {
    let charIndex = 0;
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        // Collapse newlines/indentation into a single space; strip leading/trailing formatting whitespace
        let text = (node.nodeValue || "").replace(/\s+/g, " ");
        if (!node.previousSibling || (node.previousSibling.nodeType === 1 && node.previousSibling.tagName === "BR")) {
          text = text.replace(/^\s+/, "");
        }
        if (!node.nextSibling || (node.nextSibling.nodeType === 1 && node.nextSibling.tagName === "BR")) {
          text = text.replace(/\s+$/, "");
        }
        if (node.parentNode && node.parentNode.classList && node.parentNode.classList.contains("dt-draw-wrap")) {
          text = text.trim();
        }
        if (!text) {
          node.nodeValue = "";
          return;
        }
        const frag = document.createDocumentFragment();
        for (const ch of text) {
          const span = document.createElement("span");
          if (ch === " ") {
            span.className = "wave-char wave-space";
            span.textContent = " ";
          } else {
            span.className = "wave-char";
            span.style.setProperty("--char-delay", `${Math.min(charIndex * 28, 420)}ms`);
            span.textContent = ch;
            charIndex++;
          }
          frag.appendChild(span);
        }
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "SVG" || node.hasAttribute("data-scroll-illuminate")) return;
        [...node.childNodes].forEach(walk);
      }
    };
    walk(root);
    const drawPaths = root.querySelectorAll(".dt-draw-path");
    const delaySec = Math.min(0.76, Math.max(0.42, charIndex * 0.032)).toFixed(2);
    drawPaths.forEach((p) => p.style.setProperty("--draw-delay", `${delaySec}s`));
  };

  const revealTitles = document.querySelectorAll("[data-reveal-title]");
  revealTitles.forEach(splitCharacters);

  // 3. Auto-assign Stagger Delays to Card Groups ([data-stagger-group])
  document.querySelectorAll("[data-stagger-group]").forEach((group) => {
    const items = group.querySelectorAll("[data-reveal-item]");
    items.forEach((item, idx) => {
      item.style.setProperty("--item-delay", `${Math.min(idx, 7) * 80}ms`);
    });
  });

  // 4. IntersectionObserver for RevealOnScroll (Titles, Blocks, Staggered Cards)
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6%" }
    );

    document
      .querySelectorAll("[data-reveal-title], [data-reveal-block], [data-reveal-item]")
      .forEach((el) => observer.observe(el));
  } else {
    document
      .querySelectorAll("[data-reveal-title], [data-reveal-block], [data-reveal-item]")
      .forEach((el) => el.classList.add("is-revealed"));
  }

  // 5. Scroll-Linked Progressive Character Illumination ([data-scroll-illuminate])
  const illumNodes = [];
  document.querySelectorAll("[data-scroll-illuminate]").forEach((el) => {
    const raw = el.textContent.trim();
    el.textContent = "";
    const chars = [];
    for (const ch of raw) {
      const span = document.createElement("span");
      span.className = "illum-char";
      span.textContent = ch;
      el.appendChild(span);
      chars.push(span);
    }
    illumNodes.push({ el, chars });
  });

  if (illumNodes.length > 0) {
    let ticking = false;
    const updateIllumination = () => {
      const vh = window.innerHeight || 900;
      illumNodes.forEach(({ el, chars }) => {
        const rect = el.getBoundingClientRect();
        // Progress goes from 0 (when element top is at 86% vh) to 1 (at 42% vh)
        const start = vh * 0.86;
        const end = vh * 0.42;
        const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
        const litCount = Math.round(progress * chars.length);
        chars.forEach((c, idx) => c.classList.toggle("lit", idx < litCount));
      });
      ticking = false;
    };
    updateIllumination();
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateIllumination);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  // 6. Hero BannerV2 4-Scene Clickable Switcher (Tail-Anchored Bubble + Dynamic Sticker)
  document.querySelectorAll("[data-hero-scenes]").forEach((bannerBtn) => {
    let scenes = [];
    try {
      scenes = JSON.parse(bannerBtn.getAttribute("data-hero-scenes") || "[]");
    } catch (_) {
      return;
    }
    if (scenes.length < 2) return;

    const bubble = bannerBtn.querySelector(".dt-scene-bubble");
    const wordEl = bannerBtn.querySelector(".scene-word");
    const sticker = bannerBtn.querySelector(".dt-scene-sticker");
    if (!bubble || !wordEl) return;

    let current = 0;
    let animating = false;

    const switchScene = (nextIdx) => {
      if (animating) return;
      animating = true;
      current = nextIdx % scenes.length;
      const scene = scenes[current];

      bubble.classList.add("is-exiting");
      if (sticker) sticker.classList.add("is-exiting");

      setTimeout(() => {
        wordEl.textContent = scene.word;
        bubble.style.color = scene.color;
        if (sticker) {
          sticker.textContent = scene.icon;
          sticker.style.background = scene.gradient;
        }
        bubble.classList.remove("is-exiting");
        if (sticker) sticker.classList.remove("is-exiting");
        setTimeout(() => {
          animating = false;
        }, 260);
      }, 180);
    };

    let timer = setInterval(() => switchScene(current + 1), 3600);
    bannerBtn._switchTo = (idx) => {
      clearInterval(timer);
      switchScene(idx);
      timer = setInterval(() => switchScene(current + 1), 4200);
    };
    bannerBtn.addEventListener("click", () => {
      bannerBtn._switchTo(current + 1);
    });
  });

  // 7. Generic Tab / Showcase Switchers ([data-tab-group]) + Hardware ↑/↓ Steppers
  document.querySelectorAll("[data-tab-group]").forEach((group) => {
    const groupName = group.getAttribute("data-tab-group");
    const triggers = [...group.querySelectorAll("[data-tab-target]")];
    const panels = [...document.querySelectorAll(`[data-tab-panel="${groupName}"]`)];

    const activate = (idx) => {
      const safeIdx = (idx + triggers.length) % triggers.length;
      const targetId = triggers[safeIdx].getAttribute("data-tab-target");
      triggers.forEach((t, i) => {
        const isActive = i === safeIdx;
        t.classList.toggle("active", isActive);
        const plus = t.querySelector(".dt-hw-plus");
        if (plus) plus.textContent = isActive ? "−" : "+";
      });
      panels.forEach((p) => p.classList.toggle("active", p.id === targetId));
      group.dataset.activeIndex = String(safeIdx);
    };

    group.dataset.activeIndex = "0";
    triggers.forEach((btn, idx) => {
      btn.addEventListener("click", () => activate(idx));
    });

    // Bind ↑ / ↓ hardware stepper buttons if linked via data-stepper-for="<groupName>"
    const stepperWrap = document.querySelector(`[data-stepper-for="${groupName}"]`);
    if (stepperWrap) {
      const prevBtn = stepperWrap.querySelector("[data-step-prev]");
      const nextBtn = stepperWrap.querySelector("[data-step-next]");
      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          activate(Number(group.dataset.activeIndex || 0) - 1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          activate(Number(group.dataset.activeIndex || 0) + 1);
        });
      }
    }
  });

  // 8. OfficeProductsV2 Exact 6×3 In-Place Morphing Bento Matrix (10 Cards!)
  // Reproduces DingTalk's exact geometry:
  // - 10 items total: 1 active (3×3 = 588×588) + 9 compact (1×1 = 180×180) = 18 cells (6 cols × 3 rows)
  // - Hovering any compact tile expands it IN-PLACE around its current column (Cols 1-3, Cols 2-4, Cols 3-5, or Cols 4-6),
  //   shrinking the previous card back into a 1×1 tile and gliding all 9 other tiles into the remaining 3 columns!
  document.querySelectorAll("[data-morph-matrix]").forEach((stage) => {
    const cards = [...stage.querySelectorAll(".dt-morph-card")];
    if (cards.length !== 10) return;

    const currentCols = new Array(10).fill(0);
    let activeIdx = 0;
    let activeStartCol = 0; // 0-indexed in {0, 1, 2, 3}
    let hoverTimer = null;

    const computeLayout = (nextIdx, forceStartCol = null) => {
      if (window.innerWidth <= 1080) {
        cards.forEach((c, i) => c.classList.toggle("is-active", i === nextIdx));
        activeIdx = nextIdx;
        return;
      }

      const W = stage.clientWidth || 1200;
      const GAP = 24;
      const cellW = (W - 5 * GAP) / 6;
      const cellH = 180;
      const bigW = 3 * cellW + 2 * GAP;
      const bigH = 3 * cellH + 2 * GAP; // 588px
      stage.style.height = `${bigH}px`;

      let startCol = forceStartCol;
      if (startCol === null) {
        const c = currentCols[nextIdx] ?? 0;
        // Map hovered column c ∈ {0..5} -> startCol ∈ {0..3} so c is ALWAYS inside [startCol, startCol+2]
        // Specifically: col 0,1 -> 0 (Cols 1-3); col 2 -> 1 (Cols 2-4); col 3,4 -> 2 (Cols 3-5, exact Image 3!); col 5 -> 3 (Cols 4-6)
        if (c <= 1) startCol = 0;
        else if (c === 2) startCol = 1;
        else if (c <= 4) startCol = 2;
        else startCol = 3;
      }

      activeIdx = nextIdx;
      activeStartCol = startCol;

      const availCols = [];
      for (let col = 0; col < 6; col++) {
        if (col < startCol || col > startCol + 2) availCols.push(col);
      }

      // Position active 3×3 card
      const activeCard = cards[activeIdx];
      activeCard.classList.add("is-active");
      activeCard.style.left = `${Math.round(startCol * (cellW + GAP))}px`;
      activeCard.style.top = `0px`;
      activeCard.style.width = `${Math.round(bigW)}px`;
      activeCard.style.height = `${Math.round(bigH)}px`;
      currentCols[activeIdx] = startCol;

      // Position remaining 9 compact 1×1 cards column-by-column (top-to-bottom, left-to-right)
      let k = 0;
      cards.forEach((card, idx) => {
        if (idx === activeIdx) return;
        card.classList.remove("is-active");
        const col = availCols[Math.floor(k / 3)];
        const row = k % 3;
        card.style.left = `${Math.round(col * (cellW + GAP))}px`;
        card.style.top = `${Math.round(row * (cellH + GAP))}px`;
        card.style.width = `${Math.round(cellW)}px`;
        card.style.height = `${cellH}px`;
        currentCols[idx] = col;
        k++;
      });
    };

    // Initial render: item 0 expanded on left (Cols 1-3, exact Image 2!)
    computeLayout(0, 0);

    cards.forEach((card, idx) => {
      card.addEventListener("mouseenter", () => {
        if (idx === activeIdx) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => computeLayout(idx), 55);
      });
      card.addEventListener("mouseleave", () => {
        clearTimeout(hoverTimer);
      });
      card.addEventListener("click", (e) => {
        if (e.target.closest("a") || e.target.closest("img[data-zoomable]")) return;
        if (idx !== activeIdx) computeLayout(idx);
      });
    });

    window.addEventListener("resize", () => computeLayout(activeIdx, activeStartCol), { passive: true });
  });

  // 9. Hero Video Frosted Sound Slider & Fullscreen Controls
  document.querySelectorAll(".dt-video-wrap").forEach((wrap) => {
    const video = wrap.querySelector("video");
    const muteBtn = wrap.querySelector("[data-video-mute]");
    const slider = wrap.querySelector(".dt-volume-slider");
    const fullBtn = wrap.querySelector("[data-video-fullscreen]");
    if (!video) return;

    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        if (video.paused) video.play();
        muteBtn.textContent = video.muted ? "🔇" : "🔊";
        if (slider && !video.muted && Number(slider.value) === 0) {
          slider.value = "75";
          video.volume = 0.75;
        }
      });
    }

    if (slider) {
      slider.addEventListener("input", () => {
        const v = Number(slider.value) / 100;
        video.volume = v;
        video.muted = v === 0;
        if (muteBtn) muteBtn.textContent = video.muted ? "🔇" : "🔊";
      });
    }

    if (fullBtn) {
      fullBtn.addEventListener("click", () => {
        video.muted = false;
        if (muteBtn) muteBtn.textContent = "🔊";
        video.play();
        if (video.requestFullscreen) video.requestFullscreen();
      });
    }
  });

  // 10. DingTalk AiProduction Full-Bleed Infinite Loop Carousel ([data-loop-carousel]) + Fallback Carousel
  document.querySelectorAll("[data-loop-carousel]").forEach((wrap) => {
    const viewport = wrap.querySelector(".dt-loop-viewport");
    const track = wrap.querySelector(".dt-loop-track");
    const prev = wrap.querySelector("[data-carousel-prev]");
    const next = wrap.querySelector("[data-carousel-next]");
    if (!viewport || !track) return;

    const originals = [...track.children];
    if (originals.length < 3) return;

    // Clone full set before & after for seamless infinite looping in both directions
    const fragBefore = document.createDocumentFragment();
    const fragAfter = document.createDocumentFragment();
    originals.forEach((card) => {
      const c1 = card.cloneNode(true);
      const c2 = card.cloneNode(true);
      c1.removeAttribute("data-reveal-item");
      c2.removeAttribute("data-reveal-item");
      c1.setAttribute("aria-hidden", "true");
      c2.setAttribute("aria-hidden", "true");
      fragBefore.appendChild(c1);
      fragAfter.appendChild(c2);
    });
    track.prepend(fragBefore);
    track.appendChild(fragAfter);

    const GAP = 20;
    const getCardStep = () => {
      const first = track.querySelector(".dt-tall-card");
      return (first ? first.offsetWidth : 352) + GAP;
    };
    const getSetWidth = () => getCardStep() * originals.length;

    // Start positioned in middle set with edge peeking cards (exact DingTalk 图2 framing!)
    requestAnimationFrame(() => {
      const setW = getSetWidth();
      viewport.scrollLeft = setW - Math.round(getCardStep() * 0.45);
    });

    const normalizeLoop = () => {
      const setW = getSetWidth();
      if (!setW) return;
      if (viewport.scrollLeft < setW * 0.35) {
        viewport.scrollLeft += setW;
      } else if (viewport.scrollLeft > setW * 1.65) {
        viewport.scrollLeft -= setW;
      }
    };

    viewport.addEventListener("scroll", normalizeLoop, { passive: true });

    // Smooth auto-marquee (pauses on hover, pointer drag, or manual step)
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let paused = false;
    let stepBusy = false;
    let subPixel = 0;
    let resumeTimer = null;

    const tick = () => {
      if (!prefersReduced && !paused && !stepBusy) {
        subPixel += 0.55;
        if (subPixel >= 1) {
          const move = Math.floor(subPixel);
          subPixel -= move;
          viewport.scrollLeft += move;
          normalizeLoop();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    wrap.addEventListener("mouseenter", () => {
      clearTimeout(resumeTimer);
      paused = true;
    });
    wrap.addEventListener("mouseleave", () => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        paused = false;
      }, 600);
    });

    // Smooth animated step for < / > buttons
    const stepByCard = (dir) => {
      stepBusy = true;
      normalizeLoop();
      const start = viewport.scrollLeft;
      const delta = dir * getCardStep();
      const duration = 420;
      const t0 = performance.now();
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);
      const stepAnim = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        viewport.scrollLeft = start + delta * easeOut(p);
        normalizeLoop();
        if (p < 1) {
          requestAnimationFrame(stepAnim);
        } else {
          stepBusy = false;
        }
      };
      requestAnimationFrame(stepAnim);
    };

    if (prev) prev.addEventListener("click", () => stepByCard(-1));
    if (next) next.addEventListener("click", () => stepByCard(1));

    // Pointer drag-to-scroll with 8px hysteresis so inner clicks (mini-switch / zoom) still fire cleanly
    let pointerDown = false;
    let dragged = false;
    let startX = 0;
    let startScroll = 0;

    viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, a")) return;
      pointerDown = true;
      dragged = false;
      startX = e.clientX;
      startScroll = viewport.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!pointerDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 8) {
        dragged = true;
        paused = true;
        viewport.classList.add("is-dragging");
      }
      if (dragged) {
        viewport.scrollLeft = startScroll - dx;
        normalizeLoop();
      }
    });
    window.addEventListener("pointerup", () => {
      if (!pointerDown) return;
      pointerDown = false;
      viewport.classList.remove("is-dragging");
      if (dragged) {
        setTimeout(() => { dragged = false; }, 50);
      }
    });
    viewport.addEventListener("click", (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  });

  document.querySelectorAll("[data-carousel]").forEach((wrap) => {
    const track = wrap.querySelector(".dt-carousel-track");
    const prev = wrap.querySelector("[data-carousel-prev]");
    const next = wrap.querySelector("[data-carousel-next]");
    if (!track) return;
    const step = () => Math.max(360, Math.round(track.clientWidth * 0.66));
    if (prev) prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
    if (next) next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  });

  // 11. Conic Floating Pill Brief Intro Expand on Load (just like DingTalk's QwenOfficeEntry!)
  const conicPill = document.querySelector(".dt-conic-pill");
  if (conicPill) {
    setTimeout(() => conicPill.classList.add("is-expanded"), 900);
    setTimeout(() => conicPill.classList.remove("is-expanded"), 4200);
  }

  // 12. Image Zoom Lightbox (supports data-zoom-src for full-page hi-res behind focal crops!)
  const lightbox = document.getElementById("dt-lightbox");
  const lightboxImg = lightbox ? lightbox.querySelector("img") : null;
  if (lightbox && lightboxImg) {
    document.addEventListener("click", (e) => {
      const img = e.target.closest("img[data-zoomable]");
      if (img) {
        lightboxImg.src = img.getAttribute("data-zoom-src") || img.src;
        lightboxImg.alt = img.alt || "";
        lightbox.classList.add("open");
      } else if (e.target.closest("#dt-lightbox")) {
        lightbox.classList.remove("open");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lightbox.classList.remove("open");
    });
  }

  // 12B. Boss Anxiety Hook Cards -> Sync BannerV2 Scene + Activate Proof Stage Tab + Scroll!
  const hookCards = [...document.querySelectorAll("[data-hook-card]")];
  if (hookCards.length) {
    const bannerBtn = document.querySelector("[data-hero-scenes]");
    const stageTabs = document.querySelector(".dt-stage-tabs");
    hookCards.forEach((card) => {
      card.addEventListener("click", () => {
        hookCards.forEach((c) => c.classList.toggle("is-active", c === card));
        const sceneIdx = card.getAttribute("data-hook-scene");
        if (sceneIdx !== null && bannerBtn && typeof bannerBtn._switchTo === "function") {
          bannerBtn._switchTo(Number(sceneIdx));
        }
        const tabId = card.getAttribute("data-hook-tab");
        if (tabId) {
          const tabBtn = document.querySelector(`[data-tab-target="${tabId}"]`);
          if (tabBtn) tabBtn.click();
          if (stageTabs) {
            stageTabs.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      });
    });
  }

  // 12C. Delegated In-Card Dual Screenshot Mini Switcher (with clip-path curtain wipe!) + Touch Expand
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mini-switch] .sc-mini-btn");
    if (btn) {
      e.stopPropagation();
      const bar = btn.closest("[data-mini-switch]");
      const card = btn.closest(".dt-tall-card");
      const visual = (card && card.querySelector(".dt-tall-card-visual")) || (bar && bar.closest(".dt-tall-card-visual"));
      const img = visual ? visual.querySelector("img") : null;
      if (!bar || !img) return;
      bar.querySelectorAll(".sc-mini-btn").forEach((b) => b.classList.toggle("active", b === btn));
      const src = btn.getAttribute("data-src");
      const zoomSrc = btn.getAttribute("data-zoom");
      const alt = btn.getAttribute("data-alt");
      if (src) {
        img.classList.remove("is-wiping");
        void img.offsetWidth;
        img.src = src;
        img.classList.add("is-wiping");
      }
      if (zoomSrc) img.setAttribute("data-zoom-src", zoomSrc);
      if (alt) img.alt = alt;
      return;
    }

    // Touch-device fallback: tapping a loop card toggles .is-expanded
    if (window.matchMedia && window.matchMedia("(hover: none)").matches) {
      const loopCard = e.target.closest(".dt-loop-track .dt-tall-card");
      if (loopCard && !e.target.closest("a, button, img[data-zoomable]")) {
        const wasOpen = loopCard.classList.contains("is-expanded");
        document.querySelectorAll(".dt-loop-track .dt-tall-card.is-expanded").forEach((c) => c.classList.remove("is-expanded"));
        if (!wasOpen) loopCard.classList.add("is-expanded");
      }
    }
  });

  // 12D. Dark Precision Hardware Studio: recent.design Bending Nav Indicator + 3D Cursor Tilt
  document.querySelectorAll("[data-hw-studio]").forEach((studio) => {
    const rows = [...studio.querySelectorAll(".sc-hw-row")];
    const bendWrap = studio.querySelector("[data-bending-nav]");
    const bendSvg = bendWrap ? bendWrap.querySelector(".sc-bend-svg") : null;
    const bendTrack = bendSvg ? bendSvg.querySelector(".sc-bend-track") : null;
    const bendPath = bendSvg ? bendSvg.querySelector(".sc-bend-path") : null;
    const bendDot = bendSvg ? bendSvg.querySelector(".sc-bend-dot") : null;
    const counterEl = studio.querySelector("[data-hw-index]");
    const tiltStage = studio.querySelector("[data-tilt-stage]");

    const updateBend = (targetRow) => {
      if (!bendWrap || !bendSvg || !bendPath || !bendDot || !targetRow) return;
      const wrapRect = bendWrap.getBoundingClientRect();
      const rowRect = targetRow.getBoundingClientRect();
      const H = Math.max(120, Math.round(wrapRect.height));
      bendSvg.setAttribute("viewBox", `0 0 28 ${H}`);
      if (bendTrack) bendTrack.setAttribute("d", `M 8 10 L 8 ${H - 10}`);
      const cy = Math.max(24, Math.min(H - 24, Math.round(rowRect.top - wrapRect.top + rowRect.height / 2)));
      const topY = Math.max(12, cy - 34);
      const botY = Math.min(H - 12, cy + 34);
      const d = `M 8 10 L 8 ${topY} C 8 ${topY + 18} 22 ${cy - 14} 22 ${cy} C 22 ${cy + 14} 8 ${botY - 18} 8 ${botY} L 8 ${H - 10}`;
      bendPath.setAttribute("d", d);
      bendDot.setAttribute("cy", String(cy));
    };

    const syncActiveRow = () => {
      const active = studio.querySelector(".sc-hw-row.active") || rows[0];
      if (!active) return;
      const accent = active.getAttribute("data-accent");
      const glow = active.getAttribute("data-glow");
      const num = active.getAttribute("data-hw-num");
      if (accent) studio.style.setProperty("--hw-accent", accent);
      if (glow) studio.style.setProperty("--hw-glow", glow);
      if (counterEl && num) counterEl.textContent = num;
      requestAnimationFrame(() => updateBend(active));
    };

    rows.forEach((row) => {
      row.addEventListener("mouseenter", () => updateBend(row));
      row.addEventListener("click", () => setTimeout(syncActiveRow, 20));
    });
    if (bendWrap) {
      bendWrap.addEventListener("mouseleave", () => {
        const active = studio.querySelector(".sc-hw-row.active");
        if (active) updateBend(active);
      });
    }
    studio.querySelectorAll("[data-step-prev], [data-step-next]").forEach((btn) => {
      btn.addEventListener("click", () => setTimeout(syncActiveRow, 20));
    });

    // Subtle 3D Cursor Tilt on Hardware Product Stage
    if (tiltStage && window.matchMedia && window.matchMedia("(hover: hover)").matches) {
      tiltStage.addEventListener("pointermove", (e) => {
        const wrap = tiltStage.querySelector(".sc-hw-panel.active .sc-hw-3d-wrap");
        if (!wrap) return;
        const rect = tiltStage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        wrap.style.transform = `rotateY(${(nx * 12).toFixed(2)}deg) rotateX(${(-ny * 10).toFixed(2)}deg) translateZ(8px)`;
      });
      tiltStage.addEventListener("pointerleave", () => {
        const wrap = tiltStage.querySelector(".sc-hw-panel.active .sc-hw-3d-wrap");
        if (wrap) wrap.style.transform = "rotateY(0deg) rotateX(0deg) translateZ(0px)";
      });
    }

    syncActiveRow();
    window.addEventListener("resize", syncActiveRow, { passive: true });
  });

  // 12E. Airy 2x2 Advantage Showcase Mode Toggle (ClawMouse 优势 vs 对照纯软件助手)
  document.querySelectorAll("[data-edge-showcase]").forEach((box) => {
    const btns = [...box.querySelectorAll("[data-edge-mode]")];
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-edge-mode");
        btns.forEach((b) => b.classList.toggle("active", b === btn));
        box.classList.toggle("is-diff-mode", mode === "diff");
      });
    });
  });

  // 13. Toast & Simulated Feishu Lead Form
  const showToast = (msg) => {
    const toast = document.getElementById("dt-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
  };
  window.showDtToast = showToast;

  const leadForm = document.getElementById("feishu-lead-form");
  if (leadForm) {
    leadForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const company = leadForm.querySelector('[name="company"]')?.value || "您的企业";
      showToast(`✅ 已为「${company}」分配 1 对 1 专属企业顾问，工作时间 15 分钟内致电对接！`);
      leadForm.reset();
    });
  }

  // 14. Back to Top
  const topBtn = document.querySelector("[data-scroll-top]");
  if (topBtn) {
    topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // 15. AiFoundation 3-Pillar Cards Interactive Focus State (Default Card 0 active -> switches smoothly on hover!)
  document.querySelectorAll("[data-pillars-interactive]").forEach((grid) => {
    const cards = [...grid.querySelectorAll(".dt-pillar-card")];
    if (!cards.length) return;
    cards[0].classList.add("is-hovered");
    cards.forEach((card) => {
      card.addEventListener("mouseenter", () => {
        cards.forEach((c) => c.classList.toggle("is-hovered", c === card));
      });
      card.addEventListener("focusin", () => {
        cards.forEach((c) => c.classList.toggle("is-hovered", c === card));
      });
    });
  });
});
