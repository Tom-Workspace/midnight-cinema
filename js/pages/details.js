import { initSearch } from "../utils/search.js";
import { 
  getItemDetails,
  getItemRuntimeOrSeasons, 
  getItemLanguageCode, 
  formatLanguageLabel, 
  getItemStatusLabel,
  getItemPrimaryCountry,
  getItemCreatorOrDirector
} from "../services/data.js";
import { initNav } from "../components/nav.js";

const params = new URLSearchParams(window.location.search);
const id = params.get("id");

function formatCurrency(amount) {
  if (!amount) return null;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
}

async function init() {
  initNav();
  initSearch();

  try {
    if (!id) {
      document.body.innerHTML = "<h1 style='text-align:center; margin-top:20vh;'>Missing ID ❌</h1>";
      return;
    }

    let item = await getItemDetails(id, "movie");
    if (!item?.title) {
        item = await getItemDetails(id, "tv");
    }

    if (!item?.title) {
      document.body.innerHTML = "<h1 style='text-align:center; margin-top:20vh;'>Not Found ❌</h1>";
      return;
    }

    const hero = document.getElementById("hero-bg");
    if (hero && item.backdrop_path) {
      hero.style.backgroundImage = `url(https://image.tmdb.org/t/p/w1280${item.backdrop_path})`;
    }

    const poster = document.getElementById("poster");
    if (poster && item.poster_path) {
      poster.src = `https://image.tmdb.org/t/p/w500${item.poster_path}`;
    }

    document.title = `${item.title} - MIDNIGHT CINEMA`;
    document.getElementById("title").textContent = item.title || "";
    
    const taglineElement = document.getElementById("tagline");
    if (item.tagline) {
        taglineElement.textContent = `"${item.tagline}"`;
    } else {
        taglineElement.style.display = "none";
    }

    document.getElementById("rating").textContent = Number(item.vote_average || 0).toFixed(1);
    document.getElementById("year").textContent = item.year || "-";
    document.getElementById("runtime").textContent = getItemRuntimeOrSeasons(item) || "TBA";
    
    const formattedType = String(item.type || item.mediaType || "Title").toUpperCase();
    document.getElementById("type").textContent = formattedType;

    const genresContainer = document.getElementById("genres");
    if (item.genres && item.genres.length > 0) {
        genresContainer.innerHTML = item.genres.map(g => `<span class="genre-badge">${g}</span>`).join("");
    }

    document.getElementById("overview").textContent = item.overview || "No overview available.";


    const castContainer = document.getElementById("cast-grid");
    if (item.full_cast && item.full_cast.length > 0) {
      const castHTML = item.full_cast
        .slice(0, 10)
        .map(actor => {
          const profileImg = actor.profile_path 
            ? `https://image.tmdb.org/t/p/w185${actor.profile_path}` 
            : "./assets/images/posters/poster-fallback.svg";
          
          return `
          <div class="cast-card">
             <div class="cast-img-wrap">
               <img src="${profileImg}" loading="lazy" alt="${actor.name}" onerror="this.src='./assets/images/posters/poster-fallback.svg'" />
             </div>
             <div class="cast-info">
               <p class="cast-name" title="${actor.name}">${actor.name}</p>
               <p class="cast-role" title="${actor.character}">${actor.character}</p>
             </div>
          </div>
        `})
        .join("");

      castContainer.innerHTML = castHTML;
    } else {
      document.getElementById("cast-grid").parentElement.style.display = "none";
    }

    const extraContainer = document.getElementById("extra-info");
    const creator = getItemCreatorOrDirector(item);
    const country = getItemPrimaryCountry(item);
    const language = formatLanguageLabel(getItemLanguageCode(item));
    const status = getItemStatusLabel(item);
    const budget = formatCurrency(item.budget);
    const revenue = formatCurrency(item.revenue);

    const buildInfoItem = (label, value) => {
        if (!value) return "";
        return `
            <div class="info-item">
                <span class="info-label">${label}</span>
                <span class="info-value">${value}</span>
            </div>
        `;
    };

    let extraHTML = "";
    extraHTML += buildInfoItem("Creator / Director", creator);
    extraHTML += buildInfoItem("Status", status);
    extraHTML += buildInfoItem("Original Language", language);
    extraHTML += buildInfoItem("Production Country", country);
    if (item.number_of_episodes) {
        extraHTML += buildInfoItem("Total Episodes", item.number_of_episodes);
    }
    if (item.number_of_seasons) {
        extraHTML += buildInfoItem("Total Seasons", item.number_of_seasons);
    }
    if (budget && item.budget > 0) {
        extraHTML += buildInfoItem("Budget", budget);
    }
    if (revenue && item.revenue > 0) {
        extraHTML += buildInfoItem("Revenue", revenue);
    }

    extraContainer.innerHTML = extraHTML;

    const trailerBtn = document.getElementById("trailer-btn");
    const videos = item.videos?.results || [];
    const trailer = videos.find(v => v.type === "Trailer" && v.site === "YouTube");
    if (trailer) {
        trailerBtn.onclick = () => {
            window.open(`https://www.youtube.com/watch?v=${trailer.key}`, "_blank");
        };
    } else {
        trailerBtn.style.display = "none";
    }


    document.getElementById("watch-btn").onclick = () => {
      window.location.href = `watch.html?id=${id}`;
    };

  } 
  catch (error) {
    console.error(error);
    document.body.innerHTML = "<h1 style='text-align:center; margin-top:20vh;'>An error occurred ❌</h1>";
  }
}

init();