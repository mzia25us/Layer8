(() => {
    const storageKey = "layer8-theme";
    const root = document.documentElement;

    let initialTheme = "light";

    try {
        const savedTheme = localStorage.getItem(storageKey);

        if (savedTheme === "light" || savedTheme === "dark") {
            initialTheme = savedTheme;
        }
    } catch (error) {
        console.warn("Could not read the saved theme.", error);
    }

    // Apply the saved theme before the page content appears.
    root.dataset.theme = initialTheme;

    function updateButtons() {
        const isDark = root.dataset.theme === "dark";

        document.querySelectorAll(".theme-switch").forEach((button) => {
            button.type = "button";
            button.setAttribute("aria-label", "Dark mode");
            button.setAttribute("aria-pressed", String(isDark));
            button.title = isDark
                ? "Switch to light mode"
                : "Switch to dark mode";
        });
    }

    function applyTheme(theme) {
        root.dataset.theme = theme;
        updateButtons();

        try {
            localStorage.setItem(storageKey, theme);
        } catch (error) {
            console.warn("Could not save the theme preference.", error);
        }

        // Other features can respond to theme changes later.
        window.dispatchEvent(
            new CustomEvent("layer8-theme-change", {
                detail: { theme }
            })
        );
    }

    document.addEventListener("DOMContentLoaded", () => {
        updateButtons();

        document.querySelectorAll(".theme-switch").forEach((button) => {
            button.addEventListener("click", () => {
                const nextTheme =
                    root.dataset.theme === "dark" ? "light" : "dark";

                applyTheme(nextTheme);
            });
        });
    });

    // Keep other open Layer8 tabs in sync.
    window.addEventListener("storage", (event) => {
        if (event.key !== storageKey) {
            return;
        }

        if (event.newValue === "light" || event.newValue === "dark") {
            root.dataset.theme = event.newValue;
            updateButtons();

            window.dispatchEvent(
                new CustomEvent("layer8-theme-change", {
                    detail: { theme: event.newValue }
                })
            );
        }
    });
})();