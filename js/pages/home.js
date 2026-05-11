import { initSearch } from "../utils/search.js";
import {
  getAllItems,
  getFeaturedItems,
  getMoviesByLanguage,
  getSeriesByLanguage
} from "../services/data.js";
import { renderHeroSlides, renderMediaCards } from "../components/render.js";
import { initNav } from "../components/nav.js";

const topGridElement = document.querySelector("#top-grid");
const moviesEnGridElement = document.querySelector("#movies-en-grid");
const moviesArGridElement = document.querySelector("#movies-ar-grid");
const seriesEnGridElement = document.querySelector("#series-en-grid");
const seriesArGridElement = document.querySelector("#series-ar-grid");



const heroSlidesElement = document.querySelector("#hero-swiper-slides");
let heroSwiperInstance = null;

const HOME_COUNTS = {
  hero: 11,
  top: 20,
  byLanguage: 20
};

const state = {
  searchQuery: "",
  allItems: [],
  topItems: [],
  moviesEn: [],
  moviesAr: [],
  seriesEn: [],
  seriesAr: []
};

function animateSlide(slideEl) {
  const content = slideEl.querySelector(".hero-slide-content");
  if (!content) return;

  const children = content.querySelectorAll(":scope > *"); // direct children
  children.forEach(el => {
    el.style.animation = "none";
    el.offsetHeight; 
    el.style.animation = "";
  });
}

function setupHeroSlider(featuredItems) {
  const totalSlides = renderHeroSlides(heroSlidesElement, featuredItems);

  if (!totalSlides) return;

  if (typeof window.Swiper !== "function") {
    console.error("Swiper library was not loaded");
    return;
  }

  if (heroSwiperInstance) {
    heroSwiperInstance.destroy(true, true); // (remove events, clean dom)
    heroSwiperInstance = null;
  }

  heroSwiperInstance = new window.Swiper("#hero-swiper", {
    effect: "fade",
    fadeEffect: { crossFade: true },
    speed: 900,
    loop: totalSlides > 1,
    grabCursor: true,
    keyboard: { enabled: true },
    autoplay: totalSlides > 1
      ? { delay: 2400, disableOnInteraction: false, pauseOnMouseEnter: true }
      : false,
    navigation: {
      nextEl: "#hero-swiper-next",
      prevEl: "#hero-swiper-prev"
    },
    pagination: {
      el: "#hero-swiper-pagination",
      clickable: true,
      dynamicBullets: true
    },
    on: {
      afterInit(swiper) {
        const activeSlide = swiper.slides[swiper.activeIndex];
        if (activeSlide) animateSlide(activeSlide);
      },
      slideChangeTransitionStart(swiper) {
        const activeSlide = swiper.slides[swiper.activeIndex];
        if (activeSlide) animateSlide(activeSlide);
      }
    }
  });
}

function renderSections() {
  renderMediaCards(topGridElement, state.topItems, {
    emptyText: "No top picks available"
  });

  renderMediaCards(moviesEnGridElement, state.moviesEn, {
    emptyText: "No English movies available"
  });

  renderMediaCards(moviesArGridElement, state.moviesAr, {
    emptyText: "No Arabic movies available"
  });

  renderMediaCards(seriesEnGridElement, state.seriesEn, {
    emptyText: "No English series available"
  });

  renderMediaCards(seriesArGridElement, state.seriesAr, {
    emptyText: "No Arabic series available"
  });
}

async function refreshHomeCollections() {
  const [topItems, moviesEn, moviesAr, seriesEn, seriesAr] = await Promise.all([
    getFeaturedItems({ count: HOME_COUNTS.top, language: "en", mediaType: "all" }),
    getMoviesByLanguage("en", HOME_COUNTS.byLanguage),
    getMoviesByLanguage("ar", HOME_COUNTS.byLanguage),
    getSeriesByLanguage("en", HOME_COUNTS.byLanguage),
    getSeriesByLanguage("ar", HOME_COUNTS.byLanguage)
  ]);

  state.topItems = topItems;
  state.moviesEn = moviesEn;
  state.moviesAr = moviesAr;
  state.seriesEn = seriesEn;
  state.seriesAr = seriesAr;

  renderSections();
}

async function initHomePage() {
  initNav();
  initSearch();
  

  const [featuredItems, allItems] = await Promise.all([
    getFeaturedItems({ count: HOME_COUNTS.hero, language: "en" }),
    getAllItems(),
    refreshHomeCollections()
  ]);

  state.allItems = Array.isArray(allItems) ? allItems : [];

  

  setupHeroSlider(featuredItems);
}

initHomePage();