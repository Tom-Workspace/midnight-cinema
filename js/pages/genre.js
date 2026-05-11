import { initSearch } from "../utils/search.js";

import {initNav} from '../components/nav.js';

initNav();
initSearch();

import { getMoviesByGenre, getMoviesByLanguage } from "../services/data.js";
import { renderMediaCards } from "../components/render.js";

async function loadSection({ gridId, countId, language, count, filterGenre = null }) {
  const grid = document.getElementById(gridId);
  const countEl = document.getElementById(countId);

  try {
    let items = filterGenre
      ? await getMoviesByGenre(filterGenre, { language, count })
      : await getMoviesByLanguage(language, null);
    
    if (count) {
      items = items.slice(0, count);
    }

    renderMediaCards(grid, items);

    if (countEl) {
      countEl.textContent = `${items.length} title${items.length !== 1 ? "s" : ""}`;
    }
  } catch (error) {
    console.error(`Failed to load section [${gridId}]:`, error);
    if (grid) {
      grid.innerHTML = `<p class="empty-state">Failed to load content</p>`;
    }
  }
}

async function initMoviesPage() {
  await Promise.all([

    loadSection({
      gridId: "action-grid",
      language: "all",
      count: 20,
      filterGenre: "Action",
    }),
    loadSection({
      gridId: "horror-grid",
      language: "all",
      count: 20,
      filterGenre: "Horror",
    }),
    loadSection({
      gridId: "drama-grid",
      language: "all",
      count: 20,
      filterGenre: "Drama",
    }),
    loadSection({
      gridId: "comedy-grid",
      language: "all",
      count: 20,
      filterGenre: "Comedy",
    }),
    loadSection({
      gridId: "romance-grid",
      language: "all",
      count: 20,
      filterGenre: "Romance",
    }),

  ]);
}

initMoviesPage();