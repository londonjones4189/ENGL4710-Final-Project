const teiNamespace = "http://www.tei-c.org/ns/1.0";
const teiDocument = new DOMParser().parseFromString(
  document.querySelector("#tei-pages").textContent,
  "application/xml"
);
const parseError = teiDocument.getElementsByTagName("parsererror")[0];

if (parseError) {
  throw new Error(`Unable to parse the embedded TEI: ${parseError.textContent}`);
}

const pages = Array.from(teiDocument.getElementsByTagNameNS(teiNamespace, "TEI")).map((tei, index) => {
  const body = tei.getElementsByTagNameNS(teiNamespace, "body")[0];
  if (!body) throw new Error(`TEI page ${index + 1} has no text body.`);

  const heading = body.getElementsByTagNameNS(teiNamespace, "head")[0];
  const paragraphs = Array.from(body.getElementsByTagNameNS(teiNamespace, "p"))
    .map((paragraph) => paragraph.textContent.trim());

  return {
    title: heading?.textContent.trim() || `Page ${index + 1}`,
    paragraphs
  };
});

if (pages.length === 0) {
  throw new Error("No TEI pages were found in the embedded XML.");
}

let currentPage = 0;

const pageList = document.querySelector("#page-list");
const pageKicker = document.querySelector("#page-kicker");
const pageTitle = document.querySelector("#page-title");
const pageContent = document.querySelector("#page-content");
const pageStatus = document.querySelector("#page-status");
const previousButton = document.querySelector("#previous-page");
const nextButton = document.querySelector("#next-page");
const tocLinks = Array.from(document.querySelectorAll(".toc-link"));

tocLinks[0]?.setAttribute("aria-current", "location");

const sectionObserver = new IntersectionObserver((entries) => {
  const visibleSections = entries
    .filter((entry) => entry.isIntersecting)
    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

  if (visibleSections.length === 0) return;

  const activeId = visibleSections[0].target.id;
  for (const link of tocLinks) {
    if (link.hash === `#${activeId}`) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}, {
  rootMargin: "-15% 0px -70% 0px"
});

for (const link of tocLinks) {
  const section = document.querySelector(link.hash);
  if (section) sectionObserver.observe(section);
}

function renderPage(index) {
  currentPage = index;
  const page = pages[currentPage];

  pageKicker.textContent = "The book";
  pageTitle.textContent = page.title;
  pageContent.replaceChildren(...page.paragraphs.map((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));
  pageStatus.textContent = `${currentPage + 1} / ${pages.length}`;
  previousButton.disabled = currentPage === 0;
  nextButton.disabled = currentPage === pages.length - 1;

  for (const [pageIndex, item] of Array.from(pageList.children).entries()) {
    const button = item.querySelector("button");
    if (pageIndex === currentPage) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}

for (const [index, page] of pages.entries()) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.className = "page-link";
  button.type = "button";
  button.textContent = page.title;
  button.addEventListener("click", () => renderPage(index));
  item.append(button);
  pageList.append(item);
}

previousButton.addEventListener("click", () => {
  if (currentPage > 0) renderPage(currentPage - 1);
});

nextButton.addEventListener("click", () => {
  if (currentPage < pages.length - 1) renderPage(currentPage + 1);
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft" && currentPage > 0) renderPage(currentPage - 1);
  if (event.key === "ArrowRight" && currentPage < pages.length - 1) renderPage(currentPage + 1);
});

renderPage(currentPage);
