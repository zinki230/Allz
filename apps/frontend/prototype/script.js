(function () {
  "use strict";

  // ---------- Hero background carousel ----------
  // Slides always move right -> left, including the wrap from last to first.
  // A clone of the first slide is appended at the end; when we reach it we
  // reset the track to the real first slide without transition.
  var slidesTrack = document.querySelector(".hero__slides");
  if (slidesTrack) {
    var slides = slidesTrack.querySelectorAll(".hero__slide");
    var realCount = slides.length - 1; // last node is the clone
    var index = 0;
    var reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function moveTo(i, animate) {
      if (animate === false) {
        slidesTrack.style.transition = "none";
      } else {
        slidesTrack.style.transition = "";
      }
      slidesTrack.style.transform = "translateX(-" + i * 100 + "%)";
      if (animate === false) {
        // force reflow so the no-transition state is applied before re-enabling
        void slidesTrack.offsetWidth;
        slidesTrack.style.transition = "";
      }
    }
    function advance() {
      index += 1;
      moveTo(index, true);
      if (index === realCount) {
        // landed on the clone: after the transition, jump back to slide 0
        setTimeout(function () {
          index = 0;
          moveTo(0, false);
        }, 900);
      }
    }
    if (!reduced && realCount > 1) {
      setInterval(advance, 5000);
    }
  }

  // ---------- Scroll reveal ----------
  var revealSelector = [
    ".card",
    ".collection",
    ".category",
    ".brands",
    ".promo",
    ".section-head",
    ".auth__card",
    ".filters__group",
  ].join(",");

  var items = document.querySelectorAll(revealSelector);
  items.forEach(function (el, i) {
    el.classList.add("reveal");
    el.style.setProperty("--reveal-delay", (i % 6) * 60 + "ms");
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    items.forEach(function (el) {
      io.observe(el);
    });
  } else {
    items.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  // ---------- Heart toggle ----------
  document.querySelectorAll(".card__fav").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.toggle("is-fav");
      var svg = btn.querySelector("svg");
      if (svg) svg.setAttribute("fill", btn.classList.contains("is-fav") ? "currentColor" : "none");
    });
  });

  // ---------- Password reveal ----------
  document.querySelectorAll(".field--password").forEach(function (wrap) {
    var input = wrap.querySelector("input");
    var toggle = wrap.querySelector(".field__reveal");
    if (!input || !toggle) return;
    toggle.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.classList.toggle("is-on", show);
    });
  });
})();
