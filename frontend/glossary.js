document.addEventListener("DOMContentLoaded", async () => {
    const searchInput = document.getElementById("glossary-search");
    const results = document.getElementById("glossary-results");
    const status = document.getElementById("glossary-status");

    if (window.lucide) {
        lucide.createIcons();
    }

    try {
        const response = await fetch("/frontend/glossary.json");

        if (!response.ok) {
            throw new Error("Could not load the glossary.");
        }

        const entries = await response.json();

        entries.sort((a, b) => a.term.localeCompare(b.term));

        function createEntry(entry) {
            const article = document.createElement("article");
            article.className = "glossary-entry";
            article.id = entry.id;

            const termArea = document.createElement("div");
            termArea.className = "glossary-term";

            const heading = document.createElement("h2");
            heading.textContent = entry.term;
            termArea.appendChild(heading);

            if (entry.fullName) {
                const fullName = document.createElement("p");
                fullName.textContent = entry.fullName;
                termArea.appendChild(fullName);
            }

            const explanation = document.createElement("div");

            const definition = document.createElement("p");
            definition.className = "glossary-definition";
            definition.textContent = entry.definition;
            explanation.appendChild(definition);

            if (entry.inLayer8) {
                const context = document.createElement("div");
                context.className = "glossary-context";

                const contextHeading = document.createElement("h3");
                contextHeading.textContent = "In your Layer8 report";

                const contextText = document.createElement("p");
                contextText.textContent = entry.inLayer8;

                context.append(contextHeading, contextText);
                explanation.appendChild(context);
            }

            article.append(termArea, explanation);

            return article;
        }

        function applySearch() {
            const query = searchInput.value.trim().toLowerCase();

            const matches = entries.filter((entry) => {
                const searchableText = [
                    entry.term,
                    entry.fullName,
                    entry.definition,
                    entry.inLayer8,
                    ...(entry.keywords || [])
                ].join(" ").toLowerCase();

                return searchableText.includes(query);
            });

            results.replaceChildren();

            if (matches.length === 0) {
                const empty = document.createElement("div");
                empty.className = "glossary-empty";

                const heading = document.createElement("h2");
                heading.textContent = "No matching terms";

                const message = document.createElement("p");
                message.textContent =
                    "Try an abbreviation, a related keyword, or clear your search.";

                empty.append(heading, message);
                results.appendChild(empty);
            } else {
                const fragment = document.createDocumentFragment();

                matches.forEach((entry) => {
                    fragment.appendChild(createEntry(entry));
                });

                results.appendChild(fragment);
            }

            status.textContent = query
                ? `${matches.length} of ${entries.length} terms match your search`
                : `${entries.length} terms to explore`;
        }

        searchInput.disabled = false;
        searchInput.addEventListener("input", applySearch);

        applySearch();

        // Support links such as glossary.html#tcp.
        const entryId = window.location.hash.slice(1);

        if (entryId) {
            const target = Array.from(results.children).find(
                (element) => element.id === entryId
            );

            if (target) {
                target.scrollIntoView({ block: "start" });
            }
        }
    } catch (error) {
        console.error("Glossary error:", error);
        status.textContent =
            "Could not load definitions. Please refresh to try again.";
    }
});