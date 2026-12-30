(() => {
  // Al publicar, cambia esto por la dirección donde estén alojados los .vpk.
  const BASE_DESCARGAS = "https://github.com/m3ntzer/deadlock-skins/releases/download/v1.0/";

  const { skins, contenedor } = window.DATOS;
  const $ = (id) => document.getElementById(id);
  const mb = (n) => n.toLocaleString("es-CL", { minimumFractionDigits: 1 }) + " MB";

  function nodo(etiqueta, props = {}, ...hijos) {
    const e = Object.assign(document.createElement(etiqueta), props);
    e.append(...hijos);
    return e;
  }
  function ponerDescarga(boton, v) {
    boton.href = BASE_DESCARGAS + v.archivo;
    boton.download = v.archivo;
    boton.replaceChildren(nodo("span", { textContent: "Descargar .vpk" }), nodo("small", { textContent: mb(v.mb) }));
  }

  const heroes = [...new Set(skins.map((s) => s.heroe))].sort((a, b) => a.localeCompare(b, "es"));
  $("resumen").textContent = `${skins.length} skins para ${heroes.length} héroes. Más abajo, pasa el mouse o desliza el dedo sobre una para verla por todos lados.`;
  ponerDescarga($("bajar-gato"), contenedor);

  // Portada: todas en fila
  for (const s of skins) {
    const a = nodo("a", { className: "panel", href: "#" + s.id },
      nodo("img", { src: `img/${s.versiones[0].img}-frente.webp?v=af5648d4`, alt: "", width: 540, height: 750 }),
      nodo("span", {}, nodo("b", { textContent: s.nombre, lang: "en" }), s.heroe));
    a.addEventListener("click", () => filtrar(null));
    $("fila").append(a);
  }

  // Tarjetas
  const tarjetas = skins.map((s) => {
    let actual = s.versiones[0];

    const img = nodo("img", { loading: "lazy", width: 540 * s.vistas, height: 750 });
    const vistas = nodo("div", { className: "vistas" }, img, ...Array.from({ length: s.vistas }, () => nodo("i")));
    vistas.style.setProperty("--n", s.vistas);
    const visor = nodo("div", { className: "visor", tabIndex: 0 }, vistas);
    visor.setAttribute("role", "group");
    visor.setAttribute("aria-label", `Vistas de ${s.nombre}, skin de ${s.heroe}. Usa las flechas para girar.`);
    const marcas = nodo("div", { className: "marcas" }, ...Array.from({ length: s.vistas }, () => nodo("i")));
    marcas.setAttribute("aria-hidden", "true");

    const enVista = () => Math.round(visor.scrollLeft / visor.clientWidth) || 0;
    const marcar = () => [...marcas.children].forEach((m, i) => m.classList.toggle("activa", i === enVista()));
    const ir = (i) => { visor.scrollLeft = Math.max(0, Math.min(s.vistas - 1, i)) * visor.clientWidth; };
    visor.addEventListener("scroll", marcar, { passive: true });
    visor.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = visor.getBoundingClientRect();
      ir(Math.floor(((e.clientX - r.left) / r.width) * s.vistas));
    });
    visor.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") ir(0); });
    visor.addEventListener("keydown", (e) => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!paso) return;
      e.preventDefault();
      ir(enVista() + paso);
    });

    const ampliar = nodo("button", { type: "button", className: "ampliar", textContent: "Ver en grande" });
    ampliar.setAttribute("aria-label", `Ver ${s.nombre} en grande`);
    ampliar.addEventListener("click", () => abrir(s, actual));

    const boton = nodo("a", { className: "boton" });
    const elegir = (v) => {
      actual = v;
      const src = `img/${v.img}.webp?v=af5648d4`;
      if (img.getAttribute("src") !== src) img.src = src;
      img.alt = `${s.nombre} desde ${s.vistas} ángulos`;
      ponerDescarga(boton, v);
      boton.setAttribute("aria-label", `Descargar ${s.nombre} para ${s.heroe}, ${v.nombre}, ${mb(v.mb)}`);
    };

    let version;
    if (s.versiones.length > 1) {
      version = nodo("fieldset", { className: "versiones" }, nodo("legend", { textContent: "Versión" }),
        nodo("div", { className: "opciones" }, ...s.versiones.map((v, i) => {
          const r = nodo("input", { type: "radio", name: s.id, value: v.id, checked: i === 0 });
          r.addEventListener("change", () => elegir(v));
          return nodo("label", {}, r, nodo("span", { textContent: v.nombre }));
        })));
    } else {
      version = nodo("p", { className: "unica", textContent: "Usa los sonidos originales del juego." });
    }

    elegir(actual);
    marcas.firstChild.classList.add("activa");
    const el = nodo("article", { className: "tarjeta", id: s.id },
      nodo("div", { className: "visor-marco" }, visor, ampliar), marcas,
      nodo("h3", { textContent: s.nombre, lang: "en" }), nodo("p", { className: "heroe", textContent: s.heroe }), nodo("p", { textContent: s.texto }),
      version, nodo("div", { className: "empuje" }), boton);
    $("tarjetas").append(el);
    return { el, heroe: s.heroe };
  });

  // Filtro por héroe
  const botones = [null, ...heroes].map((h) => {
    const n = h ? skins.filter((s) => s.heroe === h).length : skins.length;
    const b = nodo("button", { type: "button", textContent: `${h ?? "Todas"} ${n}` });
    b.addEventListener("click", () => {
      filtrar(h);
      $("aviso").textContent = `${n} ${n === 1 ? "skin" : "skins"}`;
    });
    $("filtros").append(b);
    return { b, h };
  });
  function filtrar(heroe) {
    tarjetas.forEach((t) => { t.el.hidden = heroe !== null && t.heroe !== heroe; });
    botones.forEach(({ b, h }) => b.setAttribute("aria-pressed", String(h === heroe)));
  }
  filtrar(null);

  // Vista grande
  const dialogo = $("grande");
  function abrir(s, v) {
    $("grande-titulo").textContent = `${s.nombre}, ${s.heroe}`;
    const hoja = nodo("div", { className: "hoja", tabIndex: 0 },
      nodo("img", { src: `img/${v.img}-grande.webp?v=af5648d4`, alt: `${s.nombre} desde ${s.vistas} ángulos`, width: v.medida[0], height: v.medida[1] }));
    const partes = [hoja];
    if (s.capturas.length) {
      partes.push(nodo("div", { className: "capturas" }, nodo("h3", { textContent: "En el juego" }),
        nodo("div", {}, ...s.capturas.map((c, i) => nodo("img", {
          src: `img/${c.img}.webp?v=af5648d4`, alt: `${s.nombre} en el juego, captura ${i + 1}`, width: c.medida[0], height: c.medida[1],
        })))));
    }
    $("grande-cuerpo").replaceChildren(...partes);
    dialogo.showModal();
    dialogo.scrollTop = 0;
  }
  $("cerrar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });

  // Si llegan con un enlace directo a una skin, las tarjetas recién existen ahora.
  if (location.hash.length > 1) $(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
})();
