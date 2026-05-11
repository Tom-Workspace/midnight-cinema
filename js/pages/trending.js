import { initSearch } from "../utils/search.js";
import { getAllItems } from "../services/data.js";
import { renderMediaCards } from "../components/render.js";
import { initNav } from "../components/nav.js";

initNav();
    initSearch();

async function loadSection({ gridId, type, count, minRating, sortBy, usedIds }) {
    const container = document.getElementById(gridId);
    if (!container) return;

    const allData = await getAllItems();
    if (!allData || !Array.isArray(allData)) {
        console.error("Data error");
        return;
    }

    let filtered = allData.filter(item => {
    const matchType = !type || item.mediaType === type || item.type === type;
    const matchRating = !minRating || Number(item.vote_average) >= minRating;

    const notUsed = !usedIds || !usedIds.has(item.id);

    return matchType && matchRating && notUsed;
});

    if (sortBy === "popularity") {
        filtered.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else {
        filtered.sort((a, b) => b.vote_average - a.vote_average);
    }

    const finalItems = count ? filtered.slice(0, count) : filtered;

    if (usedIds) {
    finalItems.forEach(item => usedIds.add(item.id));
}

    renderMediaCards(container, finalItems, {
        emptyText: "No items found"
    });
}

async function initTopRatedPage() {
     const usedIds = new Set();
    await Promise.all([

        loadSection({
            gridId: "trending-now-grid",
            count: 20,
            sortBy: "popularity",
            usedIds
        }),

        loadSection({
            gridId: "top-trending-grid",
            count: 20,
            minRating: 8,
            sortBy: "popularity",
            usedIds
        }),

        loadSection({
            gridId: "most-watched-grid",
            count: 20,
            sortBy: "popularity",
            usedIds
        }),

        loadSection({
            gridId: "top-movies-grid",
            countId: "count-movies",
            type: "movie",
            count: 20,
            minRating: 8,
            
        }),

        loadSection({
            gridId: "top-series-grid",
            countId: "count-series",
            type: "serie",
            count: 20,
            minRating: 8,
            
        })
    ]);
}

document.addEventListener("DOMContentLoaded", initTopRatedPage);