// Entry point for the site.
(function () {
  "use strict";

  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  initScrollEngine();

  /*
   * Scroll engine.
   *
   * The .room element is a tall scroll track. Inside it, the .camera sticks to
   * the top of the viewport, and the .world (holding every stop) is moved so
   * the camera looks at the right place in the room for the current scroll
   * progress. Each stop's position comes from its data-x / data-y attributes,
   * measured in screens.
   *
   * The engine only runs when motion is welcome and the screen is wide enough;
   * otherwise the stops stay a normal vertical page (no class, no transforms).
   */
  function initScrollEngine() {
    var room = document.querySelector("[data-room]");
    if (!room) return;

    var camera = room.querySelector("[data-camera]");
    var world = room.querySelector("[data-world]");
    var stops = Array.prototype.slice.call(room.querySelectorAll("[data-stop]"));
    if (!camera || !world || stops.length === 0) return;

    var root = document.documentElement;
    var navLinks = Array.prototype.slice.call(room.querySelectorAll(".stop-nav a[href^='#']"));
    var fallbackQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce), (max-width: 48rem)"
    );

    // Screens of scrolling per move between two stops, and the share of each
    // move spent holding still at either end (so each stop can be read).
    var SCREENS_PER_MOVE = 1.25;
    var HOLD = 0.2;
    // How far the camera pulls back mid-move (0 = no zoom).
    var PULL_BACK = 0.12;

    var points = stops.map(function (stop) {
      return {
        x: parseFloat(stop.getAttribute("data-x")) || 0,
        y: parseFloat(stop.getAttribute("data-y")) || 0
      };
    });

    var cols = 1;
    var rows = 1;
    points.forEach(function (p, i) {
      cols = Math.max(cols, p.x + 1);
      rows = Math.max(rows, p.y + 1);
      stops[i].style.setProperty("--stop-x", String(p.x));
      stops[i].style.setProperty("--stop-y", String(p.y));
    });
    world.style.setProperty("--world-cols", String(cols));
    world.style.setProperty("--world-rows", String(rows));

    var active = false;
    var ticking = false;
    var currentIndex = -1;
    var trackTop = 0;
    var trackDistance = 1;

    function clamp(v, min, max) {
      return Math.min(max, Math.max(min, v));
    }

    function smoothstep(t) {
      return t * t * (3 - 2 * t);
    }

    function measure() {
      var vh = window.innerHeight;
      var moves = stops.length - 1;
      room.style.height = Math.round(vh * (1 + moves * SCREENS_PER_MOVE)) + "px";
      trackTop = room.getBoundingClientRect().top + window.pageYOffset;
      trackDistance = Math.max(1, room.offsetHeight - vh);
    }

    function progress() {
      return clamp((window.pageYOffset - trackTop) / trackDistance, 0, 1);
    }

    function cameraAt(p) {
      var moves = stops.length - 1;
      if (moves < 1) {
        return { x: points[0].x, y: points[0].y, scale: 1, index: 0 };
      }
      var pos = p * moves;
      var i = Math.min(Math.floor(pos), moves - 1);
      var t = smoothstep(clamp((pos - i - HOLD) / (1 - 2 * HOLD), 0, 1));
      var a = points[i];
      var b = points[i + 1];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        scale: 1 - PULL_BACK * Math.sin(Math.PI * t),
        index: Math.round(pos)
      };
    }

    function setActive(index) {
      if (index === currentIndex) return;
      currentIndex = index;
      stops.forEach(function (stop, i) {
        stop.classList.toggle("is-active", i === index);
      });
      var id = stops[index].id;
      navLinks.forEach(function (link) {
        if (link.getAttribute("href") === "#" + id) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    function render() {
      ticking = false;
      if (!active) return;
      var p = progress();
      var cam = cameraAt(p);
      world.style.transformOrigin =
        (cam.x + 0.5) * 100 + "% " + (cam.y + 0.5) * 100 + "%";
      world.style.transform =
        "translate3d(" + -cam.x * 100 + "%, " + -cam.y * 100 + "%, 0) " +
        "scale(" + cam.scale.toFixed(4) + ")";
      // Focus can scroll the clipped camera itself; keep it pinned.
      camera.scrollLeft = 0;
      camera.scrollTop = 0;
      root.style.setProperty("--room-progress", p.toFixed(4));
      setActive(cam.index);
    }

    function requestRender() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(render);
      }
    }

    function onResize() {
      if (!active) return;
      measure();
      requestRender();
    }

    function scrollToStop(index, smooth) {
      var moves = stops.length - 1;
      var top = trackTop + (moves ? index / moves : 0) * trackDistance;
      try {
        window.scrollTo({ top: top, behavior: smooth ? "smooth" : "instant" });
      } catch (e) {
        window.scrollTo(0, top);
      }
    }

    function indexForHash(hash) {
      if (!hash || hash.charAt(0) !== "#") return -1;
      var id = decodeURIComponent(hash.slice(1));
      for (var i = 0; i < stops.length; i++) {
        if (stops[i].id === id) return i;
      }
      return -1;
    }

    function onNavClick(event) {
      if (!active) return;
      var href = event.currentTarget.getAttribute("href");
      var index = indexForHash(href);
      if (index < 0) return;
      event.preventDefault();
      scrollToStop(index, true);
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", href);
      }
    }

    function onHashChange() {
      if (!active) return;
      var index = indexForHash(window.location.hash);
      if (index >= 0) scrollToStop(index, false);
    }

    // Keyboard users: tabbing into a stop moves the camera to it.
    function onFocusIn(event) {
      if (!active) return;
      var stop = event.target.closest ? event.target.closest("[data-stop]") : null;
      if (!stop) return;
      var index = stops.indexOf(stop);
      if (index >= 0 && index !== currentIndex) scrollToStop(index, false);
    }

    function enable() {
      if (active) return;
      active = true;
      root.classList.add("has-scroll-engine");
      measure();
      window.addEventListener("scroll", requestRender, { passive: true });
      window.addEventListener("resize", onResize);
      window.addEventListener("load", onResize);
      window.addEventListener("hashchange", onHashChange);
      world.addEventListener("focusin", onFocusIn);
      navLinks.forEach(function (link) {
        link.addEventListener("click", onNavClick);
      });
      render();
    }

    function disable() {
      if (!active) return;
      active = false;
      root.classList.remove("has-scroll-engine");
      room.style.height = "";
      world.style.transform = "";
      world.style.transformOrigin = "";
      root.style.removeProperty("--room-progress");
      window.removeEventListener("scroll", requestRender);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
      window.removeEventListener("hashchange", onHashChange);
      world.removeEventListener("focusin", onFocusIn);
      navLinks.forEach(function (link) {
        link.removeEventListener("click", onNavClick);
        link.removeAttribute("aria-current");
      });
      stops.forEach(function (stop) {
        stop.classList.remove("is-active");
      });
      currentIndex = -1;
    }

    // Switch modes when the screen or motion setting changes, keeping the
    // visitor at the same stop.
    function sync() {
      var keep = currentIndex;
      if (fallbackQuery.matches) {
        disable();
        if (keep >= 0) stops[keep].scrollIntoView({ block: "start" });
      } else {
        enable();
        if (keep >= 0) scrollToStop(keep, false);
      }
    }

    if (fallbackQuery.addEventListener) {
      fallbackQuery.addEventListener("change", sync);
    } else if (fallbackQuery.addListener) {
      fallbackQuery.addListener(sync);
    }

    sync();
    onHashChange();
  }
})();
