(function () {
  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hayObservador = "IntersectionObserver" in window;
  var vaciaSrc = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'/%3E";

  var nav = document.querySelector(".nav");
  var botonMenu = document.querySelector(".nav-boton");
  var menu = document.getElementById("nav-menu");

  function cerrarMenu() {
    nav.removeAttribute("data-abierto");
    botonMenu.setAttribute("aria-expanded", "false");
    botonMenu.setAttribute("aria-label", "Abrir menú");
  }

  if (nav && botonMenu && menu) {
    botonMenu.addEventListener("click", function () {
      if (nav.hasAttribute("data-abierto")) {
        cerrarMenu();
        return;
      }
      nav.setAttribute("data-abierto", "");
      botonMenu.setAttribute("aria-expanded", "true");
      botonMenu.setAttribute("aria-label", "Cerrar menú");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) cerrarMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.hasAttribute("data-abierto")) {
        cerrarMenu();
        botonMenu.focus();
      }
    });
  }

  var revelar = document.querySelectorAll(".revelar");
  if (reducir || !hayObservador) {
    revelar.forEach(function (el) { el.classList.add("visible"); });
  } else {
    var observarRevelar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("visible");
          observarRevelar.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revelar.forEach(function (el) { observarRevelar.observe(el); });
  }

  var enlaces = document.querySelectorAll('.nav-menu a[href^="#"]');
  if (hayObservador && enlaces.length) {
    var enlacePorSeccion = {};
    var ordenSecciones = [];
    var preferida = "";
    enlaces.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      enlacePorSeccion[id] = a;
      ordenSecciones.push(id);
      a.addEventListener("click", function () {
        preferida = id;
        enlaces.forEach(function (item) { item.classList.remove("activo"); });
        a.classList.add("activo");
      });
    });
    var activas = {};
    var observarSecciones = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        activas[entrada.target.id] = entrada.isIntersecting;
      });
      var visibles = ordenSecciones.filter(function (id) { return activas[id]; });
      if (!visibles.length) return;
      var elegida = visibles.indexOf(preferida) !== -1 ? preferida : visibles[0];
      if (elegida !== preferida) preferida = "";
      enlaces.forEach(function (a) { a.classList.remove("activo"); });
      if (enlacePorSeccion[elegida]) enlacePorSeccion[elegida].classList.add("activo");
    }, { rootMargin: "-42% 0px -50% 0px" });
    ordenSecciones.forEach(function (id) {
      var seccion = document.getElementById(id);
      if (seccion) observarSecciones.observe(seccion);
    });
  }

  var pestanas = Array.prototype.slice.call(document.querySelectorAll('.pestanas [role="tab"]'));
  var panel = document.getElementById("panel-recorrido");
  var imgRecorrido = document.getElementById("recorrido-img");
  var textoRecorrido = document.getElementById("recorrido-texto");
  var ampliar = document.getElementById("ampliar-recorrido");
  var btnAnt = document.getElementById("recorrido-ant");
  var btnSig = document.getElementById("recorrido-sig");
  var indiceRecorrido = document.getElementById("recorrido-indice");
  var indiceActual = 0;
  var capturas = {};

  function comprobarImagen(ruta) {
    if (!ruta || ruta.indexOf("data:") === 0) return Promise.resolve(false);
    if (!capturas[ruta]) {
      capturas[ruta] = new Promise(function (resolver) {
        var prueba = new Image();
        prueba.onload = function () { resolver(true); };
        prueba.onerror = function () { resolver(false); };
        prueba.src = ruta;
      });
    }
    return capturas[ruta];
  }

  function cargarCaptura(img, ruta, respaldo, alt, altRespaldo, animar) {
    if (!img) return;
    var figura = img.closest(".captura");
    if (!figura) return;
    var estado = figura.querySelector(".captura-estado");
    var solicitud = Number(img.dataset.carga || 0) + 1;
    img.dataset.carga = String(solicitud);
    figura.setAttribute("aria-busy", "true");
    if (animar) img.classList.add("cambiando");

    function mostrar(origen, esRespaldo) {
      if (Number(img.dataset.carga) !== solicitud) return;
      if (origen) {
        img.dataset.vacia = "0";
        if (img.getAttribute("src") !== origen) img.src = origen;
        img.alt = esRespaldo && altRespaldo ? altRespaldo : (alt || "");
        img.hidden = false;
        figura.classList.remove("captura-vacia");
        if (estado) {
          estado.hidden = !esRespaldo;
          if (esRespaldo) estado.textContent = "Captura de referencia (Android) · Se actualizará a LyXel 1.14.0";
        }
      } else {
        img.dataset.vacia = "1";
        img.src = vaciaSrc;
        img.alt = alt || "";
        img.hidden = true;
        figura.classList.add("captura-vacia");
        if (estado) {
          estado.hidden = false;
          estado.textContent = alt || "Imagen disponible próximamente.";
        }
      }
      img.classList.remove("cambiando");
      figura.removeAttribute("aria-busy");
      if (img === imgRecorrido && ampliar) ampliar.hidden = !origen;
    }

    comprobarImagen(ruta).then(function (existe) {
      if (Number(img.dataset.carga) !== solicitud) return;
      if (existe) {
        mostrar(ruta, false);
        return;
      }
      comprobarImagen(respaldo).then(function (disponible) {
        mostrar(disponible ? respaldo : "", true);
      });
    });
  }

  function prepararCaptura(img) {
    if (!img || img.dataset.preparada === "1") return;
    img.dataset.preparada = "1";
    var actual = img.getAttribute("src") || "";
    var respaldo = img.hasAttribute("data-sin-respaldo") || actual.indexOf("data:") === 0 ? "" : (img.dataset.respaldo || actual);
    cargarCaptura(img, img.dataset.captura, respaldo, img.dataset.alt || img.alt, img.alt, false);
  }

  var observarCapturas = hayObservador ? new IntersectionObserver(function (entradas) {
    entradas.forEach(function (entrada) {
      if (!entrada.isIntersecting) return;
      var img = entrada.target.tagName === "IMG" ? entrada.target : entrada.target.querySelector("img[data-captura]");
      if (img) prepararCaptura(img);
      observarCapturas.unobserve(entrada.target);
    });
  }, { rootMargin: "300px 0px" }) : null;

  document.querySelectorAll("img[data-captura]").forEach(function (img) {
    var figura = img.closest(".captura");
    if (observarCapturas && img.loading === "lazy" && figura) observarCapturas.observe(figura);
    else prepararCaptura(img);
  });

  document.querySelectorAll(".ventana:not(.captura) img").forEach(function (img) {
    img.addEventListener("error", function () {
      var marco = img.closest(".ventana");
      if (!marco || img.dataset.vacia === "1") return;
      img.dataset.vacia = "1";
      var texto = img.alt || "Imagen disponible próximamente.";
      img.src = vaciaSrc;
      img.hidden = true;
      marco.classList.add("captura", "captura-vacia");
      var aviso = marco.querySelector("figcaption");
      if (!aviso) {
        aviso = document.createElement("figcaption");
        marco.appendChild(aviso);
      }
      aviso.classList.add("captura-estado");
      aviso.textContent = texto;
    });
  });

  function elegir(pestana, enfocar, animar) {
    var nuevoIndice = pestanas.indexOf(pestana);
    indiceActual = nuevoIndice === -1 ? 0 : nuevoIndice;
    pestanas.forEach(function (p, idx) {
      var activa = idx === indiceActual;
      p.setAttribute("aria-selected", activa ? "true" : "false");
      p.tabIndex = activa ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", pestana.id);
    textoRecorrido.textContent = pestana.dataset.texto || "";
    if (indiceRecorrido) indiceRecorrido.textContent = (indiceActual + 1) + " / " + pestanas.length;

    cargarCaptura(
      imgRecorrido,
      pestana.dataset.img,
      pestana.dataset.respaldo || "",
      pestana.dataset.alt || "",
      pestana.dataset.altRespaldo || "",
      animar !== false
    );

    if (enfocar) pestana.focus();
    var barra = pestana.parentElement;
    if (barra && barra.scrollWidth > barra.clientWidth && typeof barra.scrollTo === "function") {
      barra.scrollTo({
        left: pestana.offsetLeft - (barra.clientWidth - pestana.clientWidth) / 2,
        behavior: reducir ? "auto" : "smooth"
      });
    }
  }

  if (pestanas.length && panel && imgRecorrido && textoRecorrido) {
    pestanas.forEach(function (pestana, i) {
      pestana.addEventListener("click", function () { elegir(pestana, false, true); });
      pestana.addEventListener("keydown", function (e) {
        var destino = null;
        if (e.key === "ArrowRight") destino = pestanas[(i + 1) % pestanas.length];
        else if (e.key === "ArrowLeft") destino = pestanas[(i - 1 + pestanas.length) % pestanas.length];
        else if (e.key === "Home") destino = pestanas[0];
        else if (e.key === "End") destino = pestanas[pestanas.length - 1];
        if (destino) {
          e.preventDefault();
          elegir(destino, true, true);
        }
      });
    });

    if (btnAnt) {
      btnAnt.addEventListener("click", function () {
        elegir(pestanas[(indiceActual - 1 + pestanas.length) % pestanas.length], false, true);
      });
    }
    if (btnSig) {
      btnSig.addEventListener("click", function () {
        elegir(pestanas[(indiceActual + 1) % pestanas.length], false, true);
      });
    }

    elegir(pestanas[0], false, false);
  }

  var cifra = document.getElementById("cifra-descargas");
  if (cifra && window.fetch) {
    var historico = 27975;
    var control = "AbortController" in window ? new AbortController() : null;
    var limite = setTimeout(function () { if (control) control.abort(); }, 5000);
    fetch("https://api.github.com/repos/sudoNks/Lyxel/releases?per_page=100", { signal: control ? control.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (versiones) {
        var total = historico;
        versiones.forEach(function (v) {
          (v.assets || []).forEach(function (a) { total += a.download_count || 0; });
        });
        cifra.textContent = "+" + Math.floor(total / 1000) + " mil";
      })
      .catch(function () {})
      .then(function () { clearTimeout(limite); });
  }

  var visor = document.getElementById("visor");
  var visorImg = document.getElementById("visor-img");
  if (visor && visorImg && typeof visor.showModal === "function") {
    var origenVisor = null;
    function abrirVisor(img, origen) {
      if (!img || img.hidden || img.dataset.vacia === "1" || !img.naturalWidth) return;
      var fuente = img.currentSrc || img.src || "";
      if (!fuente || fuente.indexOf("data:") === 0) return;
      origenVisor = origen;
      visorImg.src = fuente;
      visorImg.alt = img.alt;
      visor.showModal();
    }
    document.addEventListener("click", function (e) {
      var img = e.target.closest(".ventana img");
      if (!img) return;
      abrirVisor(img, img);
    });
    document.querySelectorAll(".ventana img").forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-haspopup", "dialog");
      img.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        abrirVisor(img, img);
      });
    });
    if (ampliar) {
      ampliar.addEventListener("click", function () { abrirVisor(imgRecorrido, ampliar); });
    }
    visor.addEventListener("click", function () { visor.close(); });
    visor.addEventListener("close", function () {
      visorImg.src = vaciaSrc;
      visorImg.alt = "";
      if (origenVisor) origenVisor.focus({ preventScroll: true });
    });
  }

  function abrirGuia() {
    if (!location.hash || location.hash.length < 2) return;
    var destino = document.getElementById(location.hash.slice(1));
    if (destino && destino.matches("details.guia")) destino.open = true;
  }
  window.addEventListener("hashchange", abrirGuia);
  abrirGuia();

  document.querySelectorAll(".video").forEach(function (caja) {
    var portada = caja.querySelector(".video-portada[data-video]");
    if (!portada) return;
    var id = portada.dataset.video;
    var titulo = portada.dataset.titulo;

    function reproducir(segundo) {
      var marco = document.createElement("iframe");
      marco.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0" + (segundo ? "&start=" + segundo : "");
      marco.title = titulo;
      marco.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      marco.referrerPolicy = "strict-origin-when-cross-origin";
      marco.allowFullscreen = true;
      caja.replaceChildren(marco);
      marco.focus({ preventScroll: true });
    }

    portada.addEventListener("click", function (e) {
      e.preventDefault();
      reproducir(0);
    });

    var seccion = caja.closest("section");
    if (!seccion) return;
    seccion.querySelectorAll("a[data-segundo]").forEach(function (parte) {
      parte.addEventListener("click", function (e) {
        e.preventDefault();
        reproducir(Number(parte.dataset.segundo));
        caja.scrollIntoView({ block: "center", behavior: reducir ? "auto" : "smooth" });
      });
    });
  });

  var botonLinux = document.querySelector('.hero-botones [data-so="linux"]');
  var botonWindows = document.querySelector('.hero-botones [data-so="windows"]');
  var agente = navigator.userAgent;
  if (botonLinux && botonWindows && /Linux/.test(agente) && !/Android/.test(agente)) {
    botonLinux.classList.replace("btn-secundario", "btn-primario");
    botonWindows.classList.replace("btn-primario", "btn-secundario");
    botonWindows.parentNode.insertBefore(botonLinux, botonWindows);
  }

  var anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();
})();
