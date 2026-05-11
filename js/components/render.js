
import {
  formatLanguageLabel,
  getItemCreatorOrDirector,
  getItemLanguageCode,
  getItemPrimaryCountry,
  getItemPrimaryGenre,
  getItemRuntimeOrSeasons,
  getItemStatusLabel,
  getPosterSrc
} from "../services/data.js";

const POSTER_FALLBACK = "./assets/images/posters/poster-fallback.svg";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toMediaLabel(item) {
  return item?.mediaType === "series" || item?.type === "series" ? "Series" : "Movie";
}

function toCardMarkup(item) {
  const mediaLabel = toMediaLabel(item);
  const mediaClass = mediaLabel === "Series" ? "is-series" : "is-movie";
  const title = escapeHtml(item?.title || "Unknown title");
  const year = escapeHtml(item?.year || "-");
  const rating = Number(item?.vote_average) ? Number(item.vote_average).toFixed(1) : "N/A"; // decimal 1
  const language = formatLanguageLabel(getItemLanguageCode(item));
  const genre = escapeHtml(getItemPrimaryGenre(item));
  const runtimeOrSeasons = escapeHtml(getItemRuntimeOrSeasons(item));
  const status = escapeHtml(getItemStatusLabel(item));
  const posterSrc = getPosterSrc(item);
  const detailsLink = `./details.html?id=${encodeURIComponent(item?.id || "")}`;

  const infoItems = [genre, runtimeOrSeasons, status].filter(Boolean);
  const chipsMarkup = infoItems.length
    ? `<div class="media-extra-info">${infoItems.map((value) => `<span class="media-chip">${value}</span>`).join("")}</div>`
    : "";

  const staticBadges = [runtimeOrSeasons, status].filter(Boolean).slice(0, 2);
  const staticBadgesMarkup = staticBadges.length
    ? `<div class="media-static-badges">${staticBadges.map((value) => `<span class="media-static-badge">${value}</span>`).join("")}</div>`
    : "";

  return `
    <article class="media-card">
      <a href="${detailsLink}">
        <div class="media-poster-wrap">
          <img src="${posterSrc}" alt="${title}" loading="lazy" data-poster>
          ${staticBadgesMarkup}
          <div class="media-poster-overlay"></div>
        </div>
        <div class="media-body">
          <div class="media-overlay-top">
            <div class="media-top-line">
              <span class="pill ${mediaClass}">${mediaLabel}</span>
              <span class="media-rating">IMDb ${rating}</span>
            </div>
            ${chipsMarkup}
          </div>
          <div class="media-overlay-bottom">
            <h3 class="media-title">${title}</h3>
            <p class="media-sub">${year} • ${language}</p>
          </div>
        </div>
      </a>
    </article>
  `;
}


function toHeroSlideMarkup(item) {
  const title = escapeHtml(item?.title || "Unknown title");
  const plot = escapeHtml(item?.overview || "No plot available");
  const tagline = escapeHtml(item?.tagline || "");
  const backdropSrc = String(item?.backdrop_path || "").trim()
    ? `https://image.tmdb.org/t/p/original${item.backdrop_path}`
    : getPosterSrc(item);
  const mediaLabel = toMediaLabel(item);
  const rating = Number(item?.vote_average) ? Number(item.vote_average).toFixed(1) : "N/A";
  const year = escapeHtml(item?.year || "-");
  const language = formatLanguageLabel(getItemLanguageCode(item));
  const runtimeOrSeasons = escapeHtml(getItemRuntimeOrSeasons(item));
  const status = escapeHtml(getItemStatusLabel(item));
  const genre = escapeHtml(getItemPrimaryGenre(item));
  const country = escapeHtml(getItemPrimaryCountry(item));
  const creatorOrDirector = escapeHtml(getItemCreatorOrDirector(item));
  const detailsLink = `./details.html?id=${encodeURIComponent(item?.id || "")}`;

  const stars = Number(item?.vote_average)
    ? Math.round(Number(item.vote_average) / 2)
    : 0;
  const starsHtml = Array.from({ length: 5 }, (_, i) =>
    `<span class="hero-star ${i < stars ? "is-filled" : ""}">★</span>`
  ).join("");

  const cast = Array.isArray(item?.full_cast) ? item.full_cast.slice(0, 4) : [];
  const castHtml = cast
    .map(member => `<span class="hero-cast-name">${escapeHtml(member?.name || "")}</span>`)
    .join("");

  return `
    <article class="swiper-slide hero-slide">
      <img src="${backdropSrc}" alt="${title}" loading="eager" data-poster>
      <div class="hero-slide-content">

        <span class="hero-pill ${mediaLabel === "Series" ? "is-series" : "is-movie"}">${mediaLabel}</span>

        <h1 class="hero-title">${title}</h1>

        ${tagline ? `<p class="hero-tagline">"${tagline}"</p>` : ""}

        <div class="hero-rating-row">
          <div class="hero-stars">${starsHtml}</div>
          <span class="hero-imdb">IMDb ${rating}</span>
        </div>

        <p class="hero-plot">${plot}</p>

        <div class="hero-slide-meta">
          <span>${year}</span>
          <span>${language}</span>
          ${runtimeOrSeasons ? `<span>${runtimeOrSeasons}</span>` : ""}
          ${genre ? `<span>${genre}</span>` : ""}
          ${status ? `<span>${status}</span>` : ""}
        </div>

        ${(country || creatorOrDirector) ? `
        <div class="hero-slide-sub-meta">
          ${country ? `<span>${country}</span>` : ""}
          ${creatorOrDirector ? `<span>${creatorOrDirector}</span>` : ""}
        </div>` : ""}

        ${castHtml ? `
        <div class="hero-cast">
          <span class="hero-cast-label">Starring</span>
          ${castHtml}
        </div>` : ""}

        <a class="hero-cta" href="${detailsLink}">View Details</a>
      </div>
    </article>`;
}



function attachFallbackToPosters(containerElement) {
  containerElement.querySelectorAll("img[data-poster]").forEach((imageElement) => {
    imageElement.addEventListener(
      "error",
      () => {
        imageElement.src = POSTER_FALLBACK;
      },
      { once: true }
    );
  });
}

export function renderMediaCards(containerElement, items, options = {}) {
  if (!containerElement) return;
  const safeItems = Array.isArray(items) ? items : [];
  const emptyText = options.emptyText || "No items found";
  if (!safeItems.length) {
    containerElement.innerHTML = `<p class="empty-state">${escapeHtml(emptyText)}</p>`;
    return;
  }
  containerElement.innerHTML = safeItems.map((item) => toCardMarkup(item)).join("");
  attachFallbackToPosters(containerElement);
}

export function renderHeroSlides(containerElement, items) {
  if (!containerElement) {
    return 0;
  }

  const safeItems = Array.isArray(items) ? items : [];

  if (!safeItems.length) {
    containerElement.innerHTML = '<article class="swiper-slide hero-empty"><p>No items available</p></article>';
    return 0;
  }

  containerElement.innerHTML = safeItems.map((item) => toHeroSlideMarkup(item)).join("");
  attachFallbackToPosters(containerElement);
  return safeItems.length;
}