import { searchItems } from "../services/data.js";
import { renderMediaCards } from "../components/render.js";

export async function initSearch() {
  const globalSearchInput = document.querySelector("#global-search");
  const searchOverlayElement = document.querySelector("#search-overlay");
  const searchResultsGridElement = document.querySelector("#search-results-grid");
  const searchResultsMetaElement = document.querySelector("#search-results-meta");
  const searchClearButton = document.querySelector("#search-clear-btn");
  const searchTypeSelect = document.querySelector("#search-type");
  const searchAnimeToggle = document.querySelector("#search-anime");
  const searchPrevButton = document.querySelector("#search-prev");
  const searchNextButton = document.querySelector("#search-next");
  const searchPageInfo = document.querySelector("#search-page-info");

  if (!globalSearchInput || !searchOverlayElement) return;

  function setSearchOverlayState(isOpen) {
    if (!searchOverlayElement) return;
    searchOverlayElement.hidden = !isOpen; // hidden need false val to make the el appears
    document.body.classList.toggle("is-search-active", isOpen);
  }

  const SEARCH_PER_PAGE = 20;
  const SEARCH_MAX_PAGES = 3;

  const searchState = {
    query: "",
    page: 1,
    totalPages: 1,
    totalResults: 0,
    mediaType: "all",
    includeAnime: false
  };

  let debounceTimeout;

  function updatePagination() {
    if (searchPageInfo) {
      searchPageInfo.textContent = `Page ${searchState.page} of ${searchState.totalPages}`;
    }
    if (searchPrevButton) {
      searchPrevButton.disabled = searchState.page <= 1;
    }
    if (searchNextButton) {
      searchNextButton.disabled = searchState.page >= searchState.totalPages;
    }
  }

  async function renderSearchOverlay() {
    const normalizedQuery = String(searchState.query).trim();

    if (!normalizedQuery) {
      if (searchResultsGridElement) {
        searchResultsGridElement.innerHTML = "";
      }
      if (searchResultsMetaElement) {
        searchResultsMetaElement.textContent = "Type to search the full library";
      }
      if (searchPageInfo) {
        searchPageInfo.textContent = "";
      }
      setSearchOverlayState(false);
      return;
    }

    setSearchOverlayState(true);
    if (searchResultsMetaElement) {
      searchResultsMetaElement.textContent = `Searching for "${normalizedQuery}"...`;
    }

    const { results, totalPages, totalResults, page } = await searchItems(normalizedQuery, {
      mediaType: searchState.mediaType,
      includeAnime: searchState.includeAnime,
      page: searchState.page,
      perPage: SEARCH_PER_PAGE,
      maxPages: SEARCH_MAX_PAGES
    });

    searchState.totalPages = totalPages;
    searchState.totalResults = totalResults;
    searchState.page = page;

    if (searchResultsGridElement) {
      renderMediaCards(searchResultsGridElement, results, {
        emptyText: "No items match this search"
      });
    }

    if (searchResultsMetaElement) {
      const label = totalResults === 1 ? "result" : "results";
      searchResultsMetaElement.textContent = `${totalResults} ${label} for "${normalizedQuery}"`;
    }

    updatePagination();
  }

  function clearSearch() {
    if (globalSearchInput) {
      globalSearchInput.value = "";
    }
    searchState.query = "";
    searchState.page = 1;
    renderSearchOverlay();
  }

  searchClearButton?.addEventListener("click", clearSearch);

  globalSearchInput?.addEventListener("input", (event) => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      searchState.query = event.target.value;
      searchState.page = 1;
      renderSearchOverlay();
    }, 500);
  });

  globalSearchInput?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    clearSearch();
    globalSearchInput.blur(); 
  });

  searchTypeSelect?.addEventListener("change", (event) => {
    searchState.mediaType = event.target.value || "all";
    searchState.page = 1;
    renderSearchOverlay();
  });

  searchAnimeToggle?.addEventListener("change", (event) => {
    searchState.includeAnime = Boolean(event.target.checked);
    searchState.page = 1;
    renderSearchOverlay();
  });

  searchPrevButton?.addEventListener("click", () => {
    if (searchState.page <= 1) return;
    searchState.page -= 1;
    renderSearchOverlay();
  });

  searchNextButton?.addEventListener("click", () => {
    if (searchState.page >= searchState.totalPages) return;
    searchState.page += 1;
    renderSearchOverlay();
  });
}