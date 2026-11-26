// ---------- State ----------
const state = {
  language: null,        // nothing selected at the start (shows all)
  genres: new Set(),
  search: "",
  sort: "rating"
};

const LANGUAGES = ["Malayalam", "Tamil", "Hindi", "Hollywood"];

// ---------- Elements ----------
const languageButtons = document.getElementById("languageButtons");
const genreButtons = document.getElementById("genreButtons");
const movieGrid = document.getElementById("movieGrid");
const resultCount = document.getElementById("resultCount");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const resetBtn = document.getElementById("resetBtn");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

// ---------- Helpers ----------
// Movies of the currently selected industry (or all movies)
function moviesOfLanguage() {
  return state.language
    ? MOVIES.filter(m => m.language === state.language)
    : MOVIES;
}

// Count how many movies each genre has in the current industry.
// Only genres with at least 1 movie are ever shown, so no genre is empty.
function getGenreCounts() {
  const counts = {};
  moviesOfLanguage().forEach(m => {
    m.genres.forEach(g => {
      counts[g] = (counts[g] || 0) + 1;
    });
  });
  return counts;
}

// ---------- Separate buttons ----------
function buildLanguageButtons() {
  languageButtons.innerHTML = "";
  LANGUAGES.forEach(lang => {
    const btn = document.createElement("button");
    btn.className = "btn language" + (state.language === lang ? " active" : "");
    btn.textContent = lang;
    btn.addEventListener("click", () => {
      // clicking the selected one again un-selects it
      state.language = state.language === lang ? null : lang;
      buildLanguageButtons();
      buildGenreButtons();
      render();
    });
    languageButtons.appendChild(btn);
  });
}

function buildGenreButtons() {
  const counts = getGenreCounts();

  // remove selected genres that this industry does not have
  [...state.genres].forEach(g => {
    if (!counts[g]) state.genres.delete(g);
  });

  genreButtons.innerHTML = "";

  // "All Genres" button
  const allBtn = document.createElement("button");
  allBtn.className = "btn genre" + (state.genres.size === 0 ? " active" : "");
  allBtn.textContent = "All Genres";
  allBtn.addEventListener("click", () => {
    state.genres.clear();
    buildGenreButtons();
    render();
  });
  genreButtons.appendChild(allBtn);

  // one separate button per genre
  Object.keys(counts).sort().forEach(genre => {
    const btn = document.createElement("button");
    btn.className = "btn genre" + (state.genres.has(genre) ? " active" : "");
    btn.innerHTML = genre + '<span class="count">(' + counts[genre] + ")</span>";
    btn.addEventListener("click", () => {
      if (state.genres.has(genre)) {
        state.genres.delete(genre);
      } else {
        state.genres.add(genre);
      }
      buildGenreButtons();
      render();
    });
    genreButtons.appendChild(btn);
  });
}

// ---------- Filtering ----------
function getFilteredMovies() {
  let list = moviesOfLanguage().filter(movie => {
    if (state.search && !movie.title.toLowerCase().includes(state.search)) return false;

    // movie matches if it has ANY of the selected genres
    if (state.genres.size > 0) {
      return movie.genres.some(g => state.genres.has(g));
    }
    return true;
  });

  if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating);
  if (state.sort === "year") list.sort((a, b) => b.year - a.year);
  if (state.sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));

  return list;
}

// ---------- Rendering (name boxes only, no images) ----------
function imdbLink(title) {
  return "https://www.imdb.com/find/?q=" + encodeURIComponent(title) + "&s=tt";
}

function render() {
  const movies = getFilteredMovies();
  movieGrid.innerHTML = "";

  const where = state.language ? state.language : "all industries";
  resultCount.textContent = movies.length + " movie(s) found in " + where;

  if (movies.length === 0) {
    movieGrid.innerHTML = '<div class="empty">No movie matches your search text. Try clearing the search box.</div>';
    return;
  }

  movies.forEach(movie => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h3>${movie.title}</h3>
      <div class="meta">${movie.year} • ${movie.language} • <span class="rating">★ ${movie.rating}</span></div>
      <div class="tags">
        ${movie.genres.map(g => `<span class="tag">${g}</span>`).join("")}
      </div>
    `;
    card.addEventListener("click", () => openModal(movie));
    movieGrid.appendChild(card);
  });
}

// ---------- Details popup + similar movies ----------
function getSimilar(movie) {
  return MOVIES
    .filter(m => m.title !== movie.title)
    .map(m => ({
      movie: m,
      score:
        m.genres.filter(g => movie.genres.includes(g)).length * 2 +
        (m.language === movie.language ? 1 : 0)
    }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || b.movie.rating - a.movie.rating)
    .slice(0, 5)
    .map(x => x.movie);
}

function openModal(movie) {
  const similar = getSimilar(movie);
  modalBody.innerHTML = `
    <h2>${movie.title} (${movie.year})</h2>
    <div class="meta">${movie.language} • <span class="rating">★ ${movie.rating}</span></div>
    <div class="tags">${movie.genres.map(g => `<span class="tag">${g}</span>`).join("")}</div>
    <p>${movie.desc}</p>
    <a class="imdb-btn" href="${imdbLink(movie.title)}" target="_blank" rel="noopener">View on IMDb</a>
    <div class="similar">
      <h4>You may also like</h4>
      ${similar.map(s => `<span class="similar-item" data-title="${s.title}">${s.title}</span>`).join("")}
    </div>
  `;
  modal.classList.remove("hidden");

  modalBody.querySelectorAll(".similar-item").forEach(el => {
    el.addEventListener("click", () => {
      const m = MOVIES.find(x => x.title === el.dataset.title);
      openModal(m);
    });
  });
}

closeModal.addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", e => {
  if (e.target === modal) modal.classList.add("hidden");
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") modal.classList.add("hidden");
});

// ---------- Controls ----------
searchInput.addEventListener("input", e => {
  state.search = e.target.value.trim().toLowerCase();
  render();
});

sortSelect.addEventListener("change", e => {
  state.sort = e.target.value;
  render();
});

resetBtn.addEventListener("click", () => {
  state.language = null;
  state.genres.clear();
  state.search = "";
  state.sort = "rating";
  searchInput.value = "";
  sortSelect.value = "rating";
  buildLanguageButtons();
  buildGenreButtons();
  render();
});

// ---------- Start ----------
buildLanguageButtons();
buildGenreButtons();
render();
