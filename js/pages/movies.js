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
      gridId: "grid-english",
      countId: "count-english",
      language: "en",
      count: 20
    }),

    loadSection({
      gridId: "arabicSec",
      countId: "count-english",
      language: "ar",
      count: 20
    }),
    loadSection({
      gridId: "daramaEn",
      countId: "count-english",
      language: "en",
      count: 20,
      
    }),
    loadSection({
      gridId: "comedy",
      countId: "count-english",
      language: "all",
      count: 20,
      filterGenre: "comedy",
    }),

    loadSection({
      gridId: "horror",
      countId: "count-english",
      language: "all",
      count: 20,
      filterGenre: "horror",
    }),
    loadSection({
      gridId: "topItems",
      countId: "count-english",
      language: "all",
      count: 20,
      
    }),
    loadSection({
      gridId: "romance",
      countId: "count-english",
      language: "all",
      count: 20,
      filterGenre: "romance",
      
    }),

  ]);
}

initMoviesPage();