export function initNav() {

    const navElement = document.querySelector("[data-site-nav]");
    if (!navElement) return;

    navElement.dataset.navReady = "true";

    const toggleButton = navElement.querySelector("[data-menu-toggle]");
    const navLinksContainer = navElement.querySelector(".nav-links");
    const navLinks = navElement.querySelectorAll("[data-nav-link]");
    const currentPath = window.location.pathname.split("/").pop() || "home.html";
    const searchLabel = document.querySelector(".search-icon");
    const globalSearchInput = document.querySelector("#global-search");

    navLinks.forEach((el) => {
        let href = el.getAttribute("href").replace("./", "") || "";
        if (href === currentPath) {
            el.classList.add("is-current");
        }
    });

    if (!toggleButton || !navLinksContainer) return;

    const closeMenu = () => {
        navElement.classList.remove("is-open");
        toggleButton.setAttribute("aria-expanded", "false");
        if (globalSearchInput) {
            globalSearchInput.classList.remove("active");
        }
    };

    toggleButton.addEventListener("click", () => {
        const shouldOpen = !navElement.classList.contains("is-open");
        navElement.classList.toggle("is-open", shouldOpen);
        toggleButton.setAttribute("aria-expanded", shouldOpen ? "true" : "false");

        if (globalSearchInput) {
            globalSearchInput.classList.toggle("active", shouldOpen);
        }
    });

    navLinks.forEach((el) => {
        el.addEventListener("click", closeMenu);
    });

    let resizeTimer;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (window.innerWidth > 960) {
                closeMenu();
            }
        }, 150);
    });

    if (searchLabel && globalSearchInput) {
        searchLabel.addEventListener("click", (e) => {
            e.preventDefault();

            if (navElement.classList.contains("is-open")) return;

            globalSearchInput.classList.toggle("active");

            if (globalSearchInput.classList.contains("active")) {
                globalSearchInput.focus();
            }
        });
    }
}