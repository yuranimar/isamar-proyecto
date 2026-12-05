(function () {
  function initFiltradoColeccion() {
    const colSelect = document.getElementById("id_coleccion");
    const catSelect = document.getElementById("id_categoria");

    if (!colSelect || !catSelect) return;

    let mapaCatCol = {};
    let colACat = {};
    try {
      mapaCatCol = JSON.parse(colSelect.getAttribute("data-cat-colecciones") || "{}");
    } catch (e) {
      mapaCatCol = {};
    }
    try {
      colACat = JSON.parse(colSelect.getAttribute("data-col-categoria") || "{}");
    } catch (e) {
      colACat = {};
    }

    const opcionesCol = Array.from(colSelect.options)
      .filter((opt) => opt.value !== "")
      .map((opt) => ({
        value: opt.value,
        text: opt.text,
      }));

    function reconstruirColecciones(mantenerValor) {
      const catActiva = (catSelect.value || "").trim().toLowerCase();
      const valorPrevio = mantenerValor ? colSelect.value : "";

      const idsPermitidos =
        catActiva && Object.prototype.hasOwnProperty.call(mapaCatCol, catActiva)
          ? (mapaCatCol[catActiva] || []).map((id) => String(id))
          : null;

      const filtradas = idsPermitidos
        ? opcionesCol.filter((op) => idsPermitidos.includes(String(op.value)))
        : opcionesCol;

      const listaMostrar = filtradas.length ? filtradas : opcionesCol;

      colSelect.innerHTML = "";

      const emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.textContent = "--- Elige una colección ---";
      colSelect.appendChild(emptyOpt);

      listaMostrar.forEach((op) => {
        const optionEl = document.createElement("option");
        optionEl.value = op.value;
        optionEl.textContent = op.text;
        colSelect.appendChild(optionEl);
      });

      if (valorPrevio && listaMostrar.some((o) => String(o.value) === String(valorPrevio))) {
        colSelect.value = valorPrevio;
      } else {
        colSelect.value = "";
      }
    }

    catSelect.addEventListener("change", function () {
      reconstruirColecciones(true);
    });

    colSelect.addEventListener("change", function () {
      const colId = String(colSelect.value || "");
      const catAsociada = colACat[colId];
      if (catAsociada && !(catSelect.value || "").trim()) {
        const match = Array.from(catSelect.options).find(
          (o) => o.value.toLowerCase() === catAsociada.toLowerCase()
        );
        if (match) {
          catSelect.value = match.value;
          reconstruirColecciones(true);
        }
      }
    });

    reconstruirColecciones(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFiltradoColeccion);
  } else {
    initFiltradoColeccion();
  }
})();
