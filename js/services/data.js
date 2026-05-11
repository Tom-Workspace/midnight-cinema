const TMDB_API_KEY = "82f79bee27bce8234fb42662265100c6";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/";
const POSTER_FALLBACK = "./assets/images/posters/poster-fallback.svg";

let cachedCinemaData = null;
let tmdbGenres = {};

function toArray(value) {
    return Array.isArray(value) ? value : [];
}

function normalizeLanguage(language = "all") {
    const key = String(language).toLowerCase();
    if (key == "en" || key == "ar") return key;
    return "all";
}

function normalizeCount(count) {
    if (count === null || count === undefined || count === "") return null;
    const parsed = Number.parseInt(count, 10);
    if (Number.isNaN(parsed) || parsed <= 0) return null;
    return parsed;
}

function byLanguage(bucket, language) {
    const nLanguage = normalizeLanguage(language);
    const english = toArray(bucket?.en);
    const arabic = toArray(bucket?.ar);
    if (nLanguage === "en") return english;
    if (nLanguage === "ar") return arabic;
    return [...english, ...arabic];
}

function toTmdbLanguage(language) {
    if (language === "ar") return "ar";
    if (language === "en") return "en-US";
    return null;
}

async function fetchPaged(endpoint, params = {}, pageCount = 1) {
    const count = Number(pageCount) > 0 ? Number(pageCount) : 1;
    const requests = Array.from({ length: count }, (_, index) =>
        fetching(endpoint, { ...params, page: index + 1 })
    );
    const pages = await Promise.all(requests);
    return pages.flatMap((page) => page?.results || []);
}

export function applyCount(items, start=0, count) {
    const nCount = normalizeCount(count);
    if (!nCount) return items;
    return items.slice(start, start + nCount);
}

function sortByRating(items) {
    return [...items].sort((leftItem, rightItem) => {
        const leftRating = Number(leftItem?.vote_average) || 0;
        const rightRating = Number(rightItem?.vote_average) || 0;
        return rightRating - leftRating;
    });
}

function withMediaType(items, mediaType) {
    return items.map((item) => ({ ...item, mediaType }));
}

export async function fetching(endpoint, params = {}) {
    if (endpoint.startsWith("./")) return null;
    const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
    url.searchParams.append("api_key", TMDB_API_KEY);
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) {
            url.searchParams.append(k, v);
        }
    }
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`TMDB error: ${res.status}`);
        return await res.json();
    } catch (error) {
        console.error(error);
        return null;
    }
}

async function fetchGenres() {
    if (Object.keys(tmdbGenres).length > 0) return;
    const [movieGenres, tvGenres] = await Promise.all([
        fetching("/genre/movie/list"),
        fetching("/genre/tv/list")
    ]);
    if (movieGenres?.genres) movieGenres.genres.forEach(g => tmdbGenres[g.id] = g.name);
    if (tvGenres?.genres) tvGenres.genres.forEach(g => tmdbGenres[g.id] = g.name);
}

function getGenreIdByName(genreName) {
    const normalized = String(genreName || "").trim().toLowerCase();
    if (!normalized) return null;
    for (const [id, name] of Object.entries(tmdbGenres)) {
        if (String(name).trim().toLowerCase() === normalized) {
            return Number(id);
        }
    }
    return null;
}

async function discoverByGenre(mediaType, genreName, { language = "all", pageCount = 3 } = {}) {
    await fetchGenres();
    const genreId = getGenreIdByName(genreName);
    if (!genreId) return [];

    const endpoint = mediaType === "serie" ? "/discover/tv" : "/discover/movie";
    const mapType = mediaType === "serie" ? "serie" : "movie";
    const nLanguage = normalizeLanguage(language);

    const buildParams = (langKey) => {
        const params = { with_genres: genreId };
        const tmdbLang = toTmdbLanguage(langKey);
        if (tmdbLang) params.language = tmdbLang;
        if (langKey === "ar") params.with_original_language = "ar";
        return params;
    };

    if (nLanguage === "all") {
        const [enResults, arResults] = await Promise.all([
            fetchPaged(endpoint, buildParams("en"), pageCount),
            fetchPaged(endpoint, buildParams("ar"), pageCount)
        ]);
        const merged = [...enResults, ...arResults];
        return merged.map((item) => mapTmdbItem(item, mapType));
    }

    const results = await fetchPaged(endpoint, buildParams(nLanguage), pageCount);
    return results.map((item) => mapTmdbItem(item, mapType));
}

function mapTmdbItem(item, mediaType) {
    if (!item) return null;
    return {
        ...item,
        mediaType: mediaType,
        id: String(item.id),
        title: item.title || item.name,
        year: (item.release_date || item.first_air_date || "").substring(0, 4),
        genres: (item.genre_ids || []).map(id => tmdbGenres[id]).filter(Boolean),
        poster_path: item.poster_path,
        backdrop_path: item.backdrop_path,
        original_language: item.original_language,
    };
}

export async function getCinemaData(forceRefresh = false) {
    if (!forceRefresh && cachedCinemaData) return cachedCinemaData;
    await fetchGenres();
    const pageCount = 3;
    const [moviesEn, seriesEn, moviesAr, seriesAr] = await Promise.all([
        fetchPaged("/movie/popular", { language: "en-US" }, pageCount),
        fetchPaged("/tv/popular", { language: "en-US" }, pageCount),
        fetchPaged("/discover/movie", { with_original_language: "ar", language: "ar" }, pageCount),
        fetchPaged("/discover/tv", { with_original_language: "ar", language: "ar" }, pageCount)
    ]);
    cachedCinemaData = {
        movies: {
            en: moviesEn.map(item => mapTmdbItem(item, "movie")),
            ar: moviesAr.map(item => mapTmdbItem(item, "movie"))
        },
        series: {
            en: seriesEn.map(item => mapTmdbItem(item, "serie")),
            ar: seriesAr.map(item => mapTmdbItem(item, "serie"))
        }
    };
    return cachedCinemaData;
}

export async function getMovies({count = 8, language = "all"} = {}) {
    const cinemaData = await getCinemaData();
    const languageItems = byLanguage(cinemaData.movies, language);
    const sortedItems = sortByRating(languageItems);
    return applyCount(withMediaType(sortedItems, "movie"), 0, count);
}

export async function getSeries({count = 8, language = "all"} = {}) {
    const cinemaData = await getCinemaData();
    const languageItems = byLanguage(cinemaData.series, language);
    const sortedItems = sortByRating(languageItems);
    return applyCount(withMediaType(sortedItems, "serie"), 0, count);
}

export async function getMoviesByLanguage(language = "all", count = 8) {
    return getMovies({language, count});
}
export async function getSeriesByLanguage(language = "all", count = 8) {
    return getSeries({language, count});
}

export async function getMoviesByGenre(genreName, { language = "all", count = 20, pageCount = 3 } = {}) {
    const items = await discoverByGenre("movie", genreName, { language, pageCount });
    return applyCount(sortByRating(items), 0, count);
}

export async function getSeriesByGenre(genreName, { language = "all", count = 20, pageCount = 3 } = {}) {
    const items = await discoverByGenre("serie", genreName, { language, pageCount });
    return applyCount(sortByRating(items), 0, count);
}

export async function getAllItems() {
    const [movies, series] = await Promise.all([
        getMovies({count: null, language: "all"}),
        getSeries({count: null, language: "all"})
    ]);
    return [...movies, ...series];
}

export async function getFeaturedItems({ count = 5, language = "all", mediaType = "all" } = {}) {
    const fetchMovies = mediaType === "all" || mediaType === "movie";
    const fetchSeries = mediaType === "all" || mediaType === "serie";
    const [movies, series] = await Promise.all([
        fetchMovies ? getMovies({ count: 30, language }) : Promise.resolve([]),
        fetchSeries ? getSeries({ count: 30, language }) : Promise.resolve([])
    ]);
    const combined = sortByRating([...movies, ...series]);
    return applyCount(combined, 0, count);
}

export function filterByGenre(items, genre) {
  if (!genre || String(genre).trim().toLowerCase() === "all") return items;
  const normalizedGenre = String(genre).trim().toLowerCase();
  return items.filter((item) => {
    const genres = Array.isArray(item?.genres) ? item.genres : [];
    return genres.some((g) => String(g).trim().toLowerCase().includes(normalizedGenre));
  });
}

export async function searchItems(query = "", options = {}) {
    const normalizedQuery = String(query).trim();
    if (!normalizedQuery) {
        return { results: [], totalPages: 0, totalResults: 0, page: 1 };
    }

    await fetchGenres();

    const isArabic = /[\u0600-\u06FF]/.test(normalizedQuery);
    const searchLanguage = isArabic ? "ar" : "en-US";
    const mediaType = String(options.mediaType || "all").toLowerCase();
    const includeAnime = Boolean(options.includeAnime);
    const page = Number(options.page) > 0 ? Number(options.page) : 1;
    const perPage = Number(options.perPage) > 0 ? Number(options.perPage) : 20;
    const maxPages = Number(options.maxPages) > 0 ? Number(options.maxPages) : 3;

    const pageRequests = Array.from({ length: maxPages }, (_, index) =>
        fetching("/search/multi", {
            query: normalizedQuery,
            language: searchLanguage,
            page: index + 1
        })
    );
    const pages = await Promise.all(pageRequests);

    const rawResults = pages.flatMap((pageData) => pageData?.results || []);
    const filtered = rawResults.filter((item) => {
        const isMovie = item.media_type === "movie";
        const isTv = item.media_type === "tv";
        if (!isMovie && !isTv) return false;
        if (mediaType === "movie" && !isMovie) return false;
        if ((mediaType === "serie" || mediaType === "series") && !isTv) return false;
        const hasAnimeGenre = Array.isArray(item.genre_ids) && item.genre_ids.includes(16);
        const isJapanese = String(item.original_language || "").toLowerCase() === "ja";
        if (!includeAnime && (hasAnimeGenre || isJapanese)) return false;
        return true;
    });

    const mapped = filtered.map((item) =>
        mapTmdbItem(item, item.media_type === "tv" ? "serie" : "movie")
    );

    mapped.sort((a, b) => {
        const ratingDiff = (Number(b.vote_average) || 0) - (Number(a.vote_average) || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return (Number(b.vote_count) || 0) - (Number(a.vote_count) || 0);
    });

    const totalResults = mapped.length;
    const totalPages = Math.max(1, Math.ceil(totalResults / perPage));
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * perPage;
    const results = mapped.slice(start, start + perPage);

    return { results, totalPages, totalResults, page: safePage };
}

export function getPosterSrc(item) {
    const poster = String(item?.poster_path || "").trim();
    if (!poster) return POSTER_FALLBACK;
    return `https://image.tmdb.org/t/p/w500${poster}`;
}

export function getItemLanguageCode(item = {}) {
    return String(item?.language || item?.original_language || "").trim().toLowerCase();
}

export function formatLanguageLabel(languageCode = "") {
    if (languageCode === "ar") return "Arabic";
    if (languageCode === "en") return "English";
    return "Unknown";
}

export function getItemPrimaryGenre(item = {}) {
    if (!Array.isArray(item?.genres) || !item.genres.length) return "";
    return String(item.genres[0] || "").trim();
}

export function getItemRuntimeOrSeasons(item = {}) {
    const runtime = Number(item?.runtime) || 0;
    if (runtime > 0) return `${runtime}m`;
    const episodeRuntime = Array.isArray(item?.episode_run_time) ? Number(item.episode_run_time[0]) || 0 : 0;
    if (episodeRuntime > 0) return `${episodeRuntime}m/ep`;
    const seasons = Number(item?.number_of_seasons) || 0;
    if (seasons > 0) return `${seasons} Season${seasons > 1 ? "s" : ""}`;
    return "";
}

export function getItemStatusLabel(item = {}) {
    const status = String(item?.status || "").trim();
    if (!status) return "";
    const normalizedStatus = status.toLowerCase();
    if (normalizedStatus === "released") return "Released";
    if (normalizedStatus === "in production") return "In Production";
    return status;
}

export function getItemPrimaryCountry(item = {}) {
    if (!Array.isArray(item?.production_countries) || !item.production_countries.length) return "";
    return String(item.production_countries[0]?.name || item.production_countries[0] || "").trim();
}

export function getItemCreatorOrDirector(item = {}) {
    const director = String(item?.director || "").trim();
    if (director) return director;
    if (Array.isArray(item?.created_by) && item.created_by.length) {
        return String(item.created_by[0]?.name || "").trim();
    }
    if (item.credits?.crew) {
        const d = item.credits.crew.find(c => c.job === 'Director');
        if (d) return d.name;
    }
    return "";
}

export async function getItemDetails(id, mediaType) {
    const type = mediaType === 'serie' || mediaType === 'series' || mediaType === 'tv' ? 'tv' : 'movie';
    const data = await fetching(`/${type}/${id}`, { append_to_response: "credits,videos" });
    if (!data) return null;
    return {
        ...data,
        mediaType: type === 'tv' ? 'serie' : 'movie',
        id: String(data.id),
        title: data.title || data.name,
        year: (data.release_date || data.first_air_date || "").substring(0, 4),
        genres: (data.genres || []).map(g => g.name),
        full_cast: data.credits?.cast || [],
    };
}