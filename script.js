const state = {
  decks: [],
  activeDeckIndex: 0,
  activeSlideIndex: 0,
};

const elements = {
  deckList: document.getElementById("deckList"),
  deckSearch: document.getElementById("deckSearch"),
  activeDeckName: document.getElementById("activeDeckName"),
  slideCounter: document.getElementById("slideCounter"),
  slideImage: document.getElementById("slideImage"),
  emptyState: document.getElementById("emptyState"),
  previousSlide: document.getElementById("previousSlide"),
  nextSlide: document.getElementById("nextSlide"),
  thumbnailStrip: document.getElementById("thumbnailStrip"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebarBackdrop"),
  menuButton: document.getElementById("menuButton"),
  sidebarClose: document.getElementById("sidebarClose"),
};

function naturalKey(value) {
  return String(value).split(/(\d+)/).map((part) =>
    /^\d+$/.test(part) ? Number(part) : part.toLowerCase()
  );
}

function compareNatural(a, b) {
  const left = naturalKey(a);
  const right = naturalKey(b);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    if (left[i] === undefined) return -1;
    if (right[i] === undefined) return 1;
    if (left[i] < right[i]) return -1;
    if (left[i] > right[i]) return 1;
  }
  return 0;
}

function activeDeck() {
  return state.decks[state.activeDeckIndex] || null;
}

function renderDeckList() {
  const query = elements.deckSearch.value.trim().toLowerCase();
  const filtered = state.decks
    .map((deck, index) => ({ deck, index }))
    .filter(({ deck }) => String(deck.deck_id).toLowerCase().includes(query));

  elements.deckList.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "no-results";
    empty.textContent = "No matching decks";
    elements.deckList.append(empty);
    return;
  }

  filtered.forEach(({ deck, index }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `deck-button${index === state.activeDeckIndex ? " active" : ""}`;

    const name = document.createElement("span");
    name.className = "deck-name";
    name.textContent = deck.name || `Deck ${deck.deck_id}`;

    const count = document.createElement("span");
    count.className = "deck-count";
    count.textContent = `${deck.slides.length} slides`;

    button.append(name, count);
    button.addEventListener("click", () => selectDeck(index));
    elements.deckList.append(button);
  });
}

function renderThumbnails() {
  const deck = activeDeck();
  elements.thumbnailStrip.replaceChildren();
  if (!deck) return;

  deck.slides.forEach((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `thumbnail${index === state.activeSlideIndex ? " active" : ""}`;
    button.setAttribute("aria-label", `Go to slide ${index + 1}`);

    const image = document.createElement("img");
    image.src = `./${slide}`;
    image.alt = "";
    image.loading = index < 8 ? "eager" : "lazy";

    button.append(image);
    button.addEventListener("click", () => showSlide(index));
    elements.thumbnailStrip.append(button);
  });
}

function showSlide(index) {
  const deck = activeDeck();
  if (!deck || !deck.slides.length) return;

  state.activeSlideIndex = Math.max(0, Math.min(index, deck.slides.length - 1));
  elements.slideImage.hidden = false;
  elements.emptyState.hidden = true;
  elements.slideImage.src = `./${deck.slides[state.activeSlideIndex]}`;
  elements.slideImage.alt = `${deck.name || deck.deck_id}, slide ${state.activeSlideIndex + 1}`;
  elements.slideCounter.textContent =
    `Slide ${state.activeSlideIndex + 1} of ${deck.slides.length}`;
  elements.previousSlide.disabled = state.activeSlideIndex === 0;
  elements.nextSlide.disabled = state.activeSlideIndex === deck.slides.length - 1;

  elements.thumbnailStrip.querySelectorAll(".thumbnail").forEach((thumbnail, thumbnailIndex) => {
    thumbnail.classList.toggle("active", thumbnailIndex === state.activeSlideIndex);
  });
  elements.thumbnailStrip.querySelector(".thumbnail.active")?.scrollIntoView({
    behavior: "smooth",
    block: "nearest",
    inline: "nearest",
  });
}

function selectDeck(index) {
  state.activeDeckIndex = index;
  state.activeSlideIndex = 0;
  const deck = activeDeck();
  elements.activeDeckName.textContent = deck?.name || "No deck";
  renderDeckList();
  renderThumbnails();
  showSlide(0);
  closeSidebar();
}

function moveSlide(offset) {
  const deck = activeDeck();
  if (!deck) return;
  showSlide(state.activeSlideIndex + offset);
}

function openSidebar() {
  elements.sidebar.classList.add("open");
  elements.sidebarBackdrop.classList.add("open");
}

function closeSidebar() {
  elements.sidebar.classList.remove("open");
  elements.sidebarBackdrop.classList.remove("open");
}

elements.deckSearch.addEventListener("input", renderDeckList);
elements.previousSlide.addEventListener("click", () => moveSlide(-1));
elements.nextSlide.addEventListener("click", () => moveSlide(1));
elements.menuButton.addEventListener("click", openSidebar);
elements.sidebarClose.addEventListener("click", closeSidebar);
elements.sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLInputElement) return;
  if (event.key === "ArrowLeft") moveSlide(-1);
  if (event.key === "ArrowRight") moveSlide(1);
});

async function initialize() {
  try {
    const response = await fetch("./slides_index.json");
    if (!response.ok) throw new Error(`Index request failed (${response.status})`);
    const data = await response.json();
    state.decks = (data.decks || data).filter((deck) =>
      Array.isArray(deck.slides) && deck.slides.length
    );
    state.decks.sort((a, b) => compareNatural(a.deck_id, b.deck_id));

    if (!state.decks.length) {
      elements.activeDeckName.textContent = "No decks found";
      elements.emptyState.textContent = "No slide decks are available.";
      return;
    }

    renderDeckList();
    selectDeck(0);
  } catch (error) {
    console.error(error);
    elements.activeDeckName.textContent = "Unable to load decks";
    elements.emptyState.textContent = "Could not load slides_index.json.";
  }
}

initialize();
