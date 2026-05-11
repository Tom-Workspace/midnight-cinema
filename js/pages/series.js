import { initSearch } from "../utils/search.js";
import {initNav} from '../components/nav.js';

initNav();
initSearch();

import { getSeriesByGenre, getSeriesByLanguage } from "../services/data.js";
import { renderMediaCards } from "../components/render.js";

async function loadSection({ gridId, countId, language, count, filterGenre = null }) {
  const grid = document.getElementById(gridId);
  const countEl = document.getElementById(countId);

  try {
   
    let items = filterGenre
      ? await getSeriesByGenre(filterGenre, { language, count })
      : await getSeriesByLanguage(language, null);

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

async function initSeriesPage() {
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
      filterGenre: "Drama",
    }),
    loadSection({
      gridId: "daramaar",
      countId: "count-english",
      language: "ar",
      count: 20,
      filterGenre: "Drama",
    }),

  ]);
}

initSeriesPage();