const state = {
  region: "en_US",
  seed: "589324710948215",
  likes: 2.5,
  reviews: 1.5,
  page: 1,
  pageSize: 10,
  view: "table",
  expandedIndices: new Set(),
  currentMovies: [],
  isLoadingGallery: false,
};

function generateRandomSeed() {
  const array = new Uint32Array(2);
  crypto.getRandomValues(array);
  const bigSeed = (BigInt(array[0]) << 16n) | BigInt(array[1] & 0xffff);
  return bigSeed.toString();
}

async function fetchMovies(pageNumber) {
  const params = new URLSearchParams({
    region: state.region,
    seed: state.seed,
    likes: state.likes,
    reviews: state.reviews,
    page: pageNumber,
    pageSize: state.pageSize,
  });
  const res = await fetch(`/api/movies?${params.toString()}`);
  return await res.json();
}

async function loadTablePage() {
  const data = await fetchMovies(state.page);
  state.currentMovies = data.movies;
  renderTable(data.movies);

  document.getElementById("currentPageLabel").textContent = state.page;
  document.getElementById("pageIndicator").textContent = state.page;
  document
    .getElementById("prevPageItem")
    .classList.toggle("disabled", state.page <= 1);
}

function renderTable(movies) {
  const tbody = document.getElementById("moviesTableBody");
  tbody.innerHTML = "";

  movies.forEach((movie) => {
    const isExpanded = state.expandedIndices.has(movie.index);

    const tr = document.createElement("tr");
    tr.className = "movie-row";
    tr.innerHTML = `
      <td class="fw-bold text-muted">${movie.index}</td>
      <td class="fw-semibold text-primary">
        <i class="bi ${isExpanded ? "bi-chevron-down" : "bi-chevron-right"} me-1 small"></i>
        ${movie.title}
      </td>
      <td>${movie.actors}</td>
      <td>${movie.year}</td>
      <td><span class="badge bg-secondary-subtle text-dark border">${movie.genre}</span></td>
    `;

    tr.addEventListener("click", () => {
      if (state.expandedIndices.has(movie.index)) {
        state.expandedIndices.delete(movie.index);
      } else {
        state.expandedIndices.add(movie.index);
      }
      renderTable(state.currentMovies);
    });

    tbody.appendChild(tr);

    if (isExpanded) {
      const detailTr = document.createElement("tr");
      detailTr.className = "expanded-row";
      const bgStyle = `background: linear-gradient(135deg, hsl(${movie.trailerConfig.hue1}, 70%, 35%), hsl(${movie.trailerConfig.hue2}, 75%, 20%));`;

      const reviewsHtml =
        movie.reviews.length > 0
          ? movie.reviews
              .map(
                (r) => `
              <div class="border-bottom pb-2 mb-2">
                <div class="d-flex justify-content-between small">
                  <strong>${r.author}</strong>
                  <span class="text-warning">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
                </div>
                <div class="small text-secondary">${r.text}</div>
              </div>`,
              )
              .join("")
          : `<div class="text-muted small fst-italic">No reviews yet.</div>`;

      detailTr.innerHTML = `
        <td colspan="5" class="p-4">
          <div class="row g-4">
            <div class="col-auto">
              <div class="poster-box" style="${bgStyle}" data-play-index="${movie.index}">
                <div>
                  <div class="small text-uppercase opacity-75 mb-1">${movie.genre} • ${movie.year}</div>
                  <div>${movie.title}</div>
                </div>
                <div class="play-overlay">
                  <i class="bi bi-play-circle-fill fs-1 text-white"></i>
                </div>
              </div>
              <div class="mt-2 d-flex align-items-center justify-content-between">
                <span class="badge bg-danger"><i class="bi bi-heart-fill me-1"></i> ${movie.likes} Likes</span>
                <span class="small text-muted">${movie.reviews.length} Reviews</span>
              </div>
            </div>
            <div class="col">
              <h5 class="mb-1">${movie.title} <span class="text-muted fw-normal">(${movie.year})</span></h5>
              <p class="small text-muted mb-2"><strong>Starring:</strong> ${movie.actors}</p>
              <p class="small fst-italic text-primary mb-3">"${movie.trailerConfig.tagline}"</p>
              <h6 class="small text-uppercase text-muted fw-bold mb-2">Audience Reviews</h6>
              <div style="max-height: 160px; overflow-y: auto;">${reviewsHtml}</div>
            </div>
          </div>
        </td>
      `;

      detailTr.querySelector(".poster-box").addEventListener("click", (e) => {
        e.stopPropagation();
        openTrailerPlayer(movie);
      });

      tbody.appendChild(detailTr);
    }
  });
}

async function appendGalleryBatch() {
  if (state.isLoadingGallery) return;
  state.isLoadingGallery = true;

  const data = await fetchMovies(state.page);
  state.currentMovies.push(...data.movies);
  const grid = document.getElementById("moviesGalleryGrid");

  data.movies.forEach((movie) => {
    const bgStyle = `background: linear-gradient(135deg, hsl(${movie.trailerConfig.hue1}, 70%, 35%), hsl(${movie.trailerConfig.hue2}, 75%, 20%));`;
    const col = document.createElement("div");
    col.className = "col-12 col-sm-6 col-lg-4";

    const reviewsList =
      movie.reviews.length > 0
        ? movie.reviews
            .map(
              (r) =>
                `<div class="small border-top pt-1 mt-1"><b>${r.author}:</b> ${r.text}</div>`,
            )
            .join("")
        : `<div class="small text-muted fst-italic">No reviews.</div>`;

    col.innerHTML = `
      <div class="card h-100 shadow-sm border-0 overflow-hidden">
        <div class="gallery-poster" style="${bgStyle}">
          <div>
            <span class="badge bg-dark bg-opacity-50 position-absolute top-0 start-0 m-2">#${movie.index}</span>
            <div class="fs-5">${movie.title}</div>
            <div class="small opacity-75">${movie.year} • ${movie.genre}</div>
          </div>
          <div class="play-overlay">
            <i class="bi bi-play-circle-fill fs-1 text-white"></i>
          </div>
        </div>
        <div class="card-body d-flex flex-column">
          <p class="small text-muted mb-2"><i class="bi bi-people-fill me-1"></i> ${movie.actors}</p>
          <div class="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
            <span class="badge bg-danger"><i class="bi bi-heart-fill me-1"></i> ${movie.likes}</span>
            <button class="btn btn-sm btn-outline-secondary toggle-card-details">
              Reviews (${movie.reviews.length})
            </button>
          </div>
          <div class="card-reviews-box d-none mt-2 bg-light p-2 rounded" style="max-height: 130px; overflow-y: auto;">
            ${reviewsList}
          </div>
        </div>
      </div>
    `;

    col
      .querySelector(".gallery-poster")
      .addEventListener("click", () => openTrailerPlayer(movie));
    col.querySelector(".toggle-card-details").addEventListener("click", () => {
      col.querySelector(".card-reviews-box").classList.toggle("d-none");
    });

    grid.appendChild(col);
  });

  state.page += 1;
  state.isLoadingGallery = false;
}

const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && state.view === "gallery") {
    appendGalleryBatch();
  }
});
observer.observe(document.getElementById("scrollSentinel"));

function resetAndReload(keepExpanded = false) {
  if (!keepExpanded) {
    state.expandedIndices.clear();
  }
  state.page = 1;
  state.currentMovies = [];

  if (state.view === "table") {
    loadTablePage();
  } else {
    document.getElementById("moviesGalleryGrid").innerHTML = "";
    window.scrollTo({ top: 0, behavior: "instant" });
    appendGalleryBatch();
  }
}

document.getElementById("regionSelect").addEventListener("change", (e) => {
  state.region = e.target.value;
  resetAndReload();
});

document.getElementById("seedInput").addEventListener("input", (e) => {
  state.seed = e.target.value || "0";
  resetAndReload();
});

document.getElementById("randomSeedBtn").addEventListener("click", () => {
  const newSeed = generateRandomSeed();
  document.getElementById("seedInput").value = newSeed;
  state.seed = newSeed;
  resetAndReload();
});

document.getElementById("likesInput").addEventListener("input", (e) => {
  state.likes = parseFloat(e.target.value);
  document.getElementById("likesValDisplay").textContent =
    state.likes.toFixed(1);
  if (state.view === "table") loadTablePage();
  else resetAndReload(true);
});

document.getElementById("reviewsInput").addEventListener("input", (e) => {
  state.reviews = parseFloat(e.target.value);
  document.getElementById("reviewsValDisplay").textContent =
    state.reviews.toFixed(1);
  if (state.view === "table") loadTablePage();
  else resetAndReload(true);
});

document.getElementById("prevPageBtn").addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    state.expandedIndices.clear();
    loadTablePage();
  }
});

document.getElementById("nextPageBtn").addEventListener("click", () => {
  state.page += 1;
  state.expandedIndices.clear();
  loadTablePage();
});

document.getElementById("btnTableView").addEventListener("change", () => {
  state.view = "table";
  document.getElementById("tableViewSection").classList.remove("d-none");
  document.getElementById("galleryViewSection").classList.add("d-none");
  resetAndReload();
});

document.getElementById("btnGalleryView").addEventListener("change", () => {
  state.view = "gallery";
  document.getElementById("tableViewSection").classList.add("d-none");
  document.getElementById("galleryViewSection").classList.remove("d-none");
  resetAndReload();
});

let currentPlayingMovie = null;

function openTrailerPlayer(movie) {
  currentPlayingMovie = movie;
  document.getElementById("trailerModalTitle").textContent =
    `${movie.title} (${movie.year}) — Official Trailer`;
  document.getElementById("trailerMetaInfo").textContent =
    `Starring: ${movie.actors}`;

  const modalEl = document.getElementById("trailerModal");
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
  modal.show();

  if (typeof startCanvasTrailer === "function") {
    startCanvasTrailer(movie, true);
  }
}
document.getElementById("replayTrailerBtn").addEventListener("click", () => {
  if (currentPlayingMovie) {
    startCanvasTrailer(currentPlayingMovie, true);
  }
});

document
  .getElementById("trailerModal")
  .addEventListener("hidden.bs.modal", () => {
    stopActiveTrailer();
  });

document.getElementById("exportZipBtn").addEventListener("click", async () => {
  const btn = document.getElementById("exportZipBtn");
  const moviesToExport = state.currentMovies.slice(0, state.pageSize);
  if (moviesToExport.length === 0) return;

  const originalHtml = btn.innerHTML;
  btn.disabled = true;

  try {
    const zip = new JSZip();
    for (let i = 0; i < moviesToExport.length; i++) {
      const m = moviesToExport[i];
      btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> ${i + 1}/${moviesToExport.length}`;
      const videoBlob = await recordMovieVideoBlob(m);
      const safeName =
        m.title.replace(/[^a-zA-Z0-9а-яА-ЯёЁіІїЇєЄäöüßÄÖÜ _-]/g, "").trim() ||
        `movie_${m.index}`;
      zip.file(`${safeName}.webm`, videoBlob);
    }

    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Zipping...`;
    const zipBlob = await zip.generateAsync({ type: "blob" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(zipBlob);
    link.download = `trailers_${state.region}_seed_${state.seed}_page_${state.page}.zip`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error("Export error:", err);
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
});
document.getElementById("replayTrailerBtn").addEventListener("click", () => {
  if (currentPlayingMovie) {
    startCanvasTrailer(currentPlayingMovie, true);
  }
});

document
  .getElementById("trailerModal")
  .addEventListener("hidden.bs.modal", () => {
    stopActiveTrailer();
  });

document.getElementById("exportZipBtn").addEventListener("click", async () => {
  const btn = document.getElementById("exportZipBtn");
  const moviesToExport = state.currentMovies.slice(0, state.pageSize);
  if (moviesToExport.length === 0) return;

  const originalHtml = btn.innerHTML;
  btn.disabled = true;

  try {
    const zip = new JSZip();
    for (let i = 0; i < moviesToExport.length; i++) {
      const m = moviesToExport[i];
      btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> ${i + 1}/${moviesToExport.length}`;
      const videoBlob = await recordMovieVideoBlob(m);
      const safeName =
        m.title.replace(/[^a-zA-Z0-9а-яА-ЯёЁіІїЇєЄäöüßÄÖÜ _-]/g, "").trim() ||
        `movie_${m.index}`;
      zip.file(`${safeName}.webm`, videoBlob);
    }

    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Zipping...`;
    const zipBlob = await zip.generateAsync({ type: "blob" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(zipBlob);
    link.download = `trailers_${state.region}_seed_${state.seed}_page_${state.page}.zip`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch (err) {
    console.error("Export error:", err);
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHtml;
  }
});

loadTablePage();
