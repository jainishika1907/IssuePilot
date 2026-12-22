"use strict";

const API_ENDPOINT = "/api/issues/search";
const GITHUB_SEARCH_RESULT_CAP = 1000;
const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

const state = {
  page: 1,
  perPage: 10,
  totalCount: 0,
  isLoading: false,
  lastQuery: null
};

const elements = {
  navToggle: document.getElementById("nav-toggle"),
  navMenu: document.getElementById("nav-menu"),
  heroForm: document.getElementById("hero-search-form"),
  heroKeyword: document.getElementById("hero-keyword"),
  quickChips: document.querySelectorAll(".quick-chip"),
  filterForm: document.getElementById("filter-form"),
  keywordInput: document.getElementById("filter-keyword"),
  languageInput: document.getElementById("filter-language"),
  labelInput: document.getElementById("filter-label"),
  repositoryInput: document.getElementById("filter-repository"),
  repoError: document.getElementById("repo-error"),
  stateSelect: document.getElementById("filter-state"),
  sortSelect: document.getElementById("filter-sort"),
  orderSelect: document.getElementById("filter-order"),
  perPageSelect: document.getElementById("filter-per-page"),
  resetBtn: document.getElementById("reset-filters-btn"),
  submitBtn: document.getElementById("search-submit-btn"),
  submitBtnText: document.getElementById("search-btn-text"),
  resultsMeta: document.getElementById("results-meta"),
  resultsSummary: document.getElementById("results-summary"),
  resultsNote: document.getElementById("results-note"),
  resultsContainer: document.getElementById("results-container"),
  pagination: document.getElementById("pagination"),
  prevPageBtn: document.getElementById("prev-page-btn"),
  nextPageBtn: document.getElementById("next-page-btn"),
  pageIndicator: document.getElementById("page-indicator"),
  totalCountBadge: document.getElementById("total-count-badge")
};

function init() {
  bindNavigation();
  bindForms();
  bindPagination();
  fetchIssues(1);
}

function bindNavigation() {
  if (!elements.navToggle || !elements.navMenu) return;

  elements.navToggle.addEventListener("click", () => {
    const isOpen = elements.navMenu.classList.toggle("is-open");
    elements.navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  elements.navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      elements.navMenu.classList.remove("is-open");
      elements.navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function bindForms() {
  elements.heroForm.addEventListener("submit", (event) => {
    event.preventDefault();
    elements.keywordInput.value = elements.heroKeyword.value.trim();
    scrollToExplore();
    fetchIssues(1);
  });

  elements.quickChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const label = chip.dataset.label || "";
      elements.labelInput.value = label;
      scrollToExplore();
      fetchIssues(1);
    });
  });

  elements.filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    fetchIssues(1);
  });

  elements.repositoryInput.addEventListener("input", () => {
    clearRepositoryError();
  });

  elements.resetBtn.addEventListener("click", () => {
    elements.filterForm.reset();
    elements.heroKeyword.value = "";
    clearRepositoryError();
    fetchIssues(1);
  });
}

function bindPagination() {
  elements.prevPageBtn.addEventListener("click", () => {
    if (state.page > 1 && !state.isLoading) {
      fetchIssues(state.page - 1);
      scrollToExplore();
    }
  });

  elements.nextPageBtn.addEventListener("click", () => {
    if (!state.isLoading && hasNextPage()) {
      fetchIssues(state.page + 1);
      scrollToExplore();
    }
  });
}

function scrollToExplore() {
  const exploreSection = document.getElementById("explore");
  if (exploreSection) {
    exploreSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function validateRepositoryInput() {
  const repo = elements.repositoryInput.value.trim();
  if (!repo) {
    clearRepositoryError();
    return true;
  }
  if (!REPOSITORY_PATTERN.test(repo)) {
    elements.repositoryInput.classList.add("is-invalid");
    elements.repoError.textContent = "Use owner/repository format (e.g., fastapi/fastapi).";
    elements.repoError.hidden = false;
    return false;
  }
  clearRepositoryError();
  return true;
}

function clearRepositoryError() {
  elements.repositoryInput.classList.remove("is-invalid");
  elements.repoError.textContent = "";
  elements.repoError.hidden = true;
}

function buildSearchParams(page) {
  const params = new URLSearchParams();

  const keyword = elements.keywordInput.value.trim();
  const language = elements.languageInput.value.trim();
  const label = elements.labelInput.value.trim();
  const repository = elements.repositoryInput.value.trim();
  const issueState = elements.stateSelect.value;
  const sort = elements.sortSelect.value;
  const order = elements.orderSelect.value;
  const perPage = Number(elements.perPageSelect.value) || 10;

  if (keyword) params.set("keyword", keyword);
  if (language) params.set("language", language);
  if (label) params.set("label", label);
  if (repository) params.set("repository", repository);

  params.set("state", issueState);
  params.set("sort", sort);
  params.set("order", order);
  params.set("per_page", String(perPage));
  params.set("page", String(page));

  return { params, perPage };
}

async function fetchIssues(page = 1) {
  if (state.isLoading) return;
  if (!validateRepositoryInput()) return;

  const { params, perPage } = buildSearchParams(page);
  state.page = page;
  state.perPage = perPage;
  state.lastQuery = params.toString();

  setLoadingState(true);

  try {
    const response = await fetch(`${API_ENDPOINT}?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok || !payload || payload.success !== true) {
      const errorMessage = extractErrorMessage(payload, response.status);
      renderErrorState(errorMessage);
      return;
    }

    const data = payload.data || {};
    const issues = Array.isArray(data.issues) ? data.issues : [];
    state.totalCount = Number(data.total_count) || 0;
    state.page = Number(data.page) || page;
    state.perPage = Number(data.per_page) || perPage;

    renderIssues(issues, Boolean(data.incomplete_results));
    updatePagination();
  } catch (error) {
    renderErrorState("Unable to reach the IssuePilot server. Please verify the backend is running and try again.");
  } finally {
    setLoadingState(false);
  }
}

async function parseJsonSafely(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function extractErrorMessage(payload, statusCode) {
  if (payload && typeof payload.detail === "string" && payload.detail.trim()) {
    return payload.detail;
  }
  if (payload && Array.isArray(payload.detail) && payload.detail.length > 0) {
    const first = payload.detail[0];
    if (first && typeof first.msg === "string") {
      return `Invalid filter input: ${first.msg}`;
    }
  }
  if (payload && typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  return `Request failed with status ${statusCode}.`;
}

function setLoadingState(loading) {
  state.isLoading = loading;
  elements.submitBtn.disabled = loading;
  elements.resetBtn.disabled = loading;
  elements.submitBtnText.textContent = loading ? "Searching..." : "Search Issues";

  if (loading) {
    elements.prevPageBtn.disabled = true;
    elements.nextPageBtn.disabled = true;
    renderSkeletons(4);
  }
}

function renderSkeletons(count) {
  elements.resultsMeta.hidden = true;
  elements.pagination.hidden = true;
  elements.resultsContainer.replaceChildren();

  for (let i = 0; i < count; i += 1) {
    const card = document.createElement("div");
    card.className = "skeleton-card";
    card.setAttribute("aria-hidden", "true");

    const line1 = document.createElement("div");
    line1.className = "skeleton-line skeleton-sm";

    const line2 = document.createElement("div");
    line2.className = "skeleton-line skeleton-lg";

    const line3 = document.createElement("div");
    line3.className = "skeleton-line skeleton-md";

    const line4 = document.createElement("div");
    line4.className = "skeleton-line skeleton-short";

    card.append(line1, line2, line3, line4);
    elements.resultsContainer.appendChild(card);
  }
}

function renderIssues(issues, incompleteResults) {
  elements.resultsContainer.replaceChildren();

  if (issues.length === 0) {
    elements.resultsMeta.hidden = true;
    elements.pagination.hidden = true;
    renderEmptyState();
    return;
  }

  const startItem = (state.page - 1) * state.perPage + 1;
  const endItem = startItem + issues.length - 1;
  elements.resultsSummary.textContent = `Showing ${startItem}–${endItem} of ${state.totalCount.toLocaleString()} matching issues`;

  if (state.totalCount > GITHUB_SEARCH_RESULT_CAP || incompleteResults) {
    elements.resultsNote.textContent =
      state.totalCount > GITHUB_SEARCH_RESULT_CAP
        ? "GitHub Search API caps accessible results at 1,000."
        : "GitHub marked these results as partial due to search timeout.";
    elements.resultsNote.hidden = false;
  } else {
    elements.resultsNote.hidden = true;
  }

  elements.resultsMeta.hidden = false;

  const fragment = document.createDocumentFragment();
  issues.forEach((issue) => {
    fragment.appendChild(createIssueCard(issue));
  });
  elements.resultsContainer.appendChild(fragment);
}

function createIssueCard(issue) {
  const card = document.createElement("article");
  card.className = "issue-card";

  // Top row: repo + issue number + status badge
  const topRow = document.createElement("div");
  topRow.className = "issue-card-top";

  const repoWrap = document.createElement("div");
  repoWrap.className = "issue-repo-wrap";

  const repoSpan = document.createElement("span");
  repoSpan.className = "issue-repo";
  repoSpan.textContent = issue.repository || "unknown/repository";

  const numSpan = document.createElement("span");
  numSpan.className = "issue-number";
  numSpan.textContent = issue.number != null ? `#${issue.number}` : "";

  repoWrap.append(repoSpan, numSpan);

  const issueStatus = String(issue.state || "open").toLowerCase();
  const statusBadge = document.createElement("span");
  statusBadge.className = `status-badge ${issueStatus === "closed" ? "status-closed" : "status-open"}`;
  statusBadge.textContent = issueStatus;

  topRow.append(repoWrap, statusBadge);

  // Title
  const titleEl = document.createElement("h3");
  titleEl.className = "issue-title";
  titleEl.textContent = issue.title || "Untitled issue";

  // Description preview
  const descEl = document.createElement("p");
  const cleanedDescription = cleanDescription(issue.description);
  descEl.className = cleanedDescription ? "issue-description" : "issue-description is-empty";
  descEl.textContent = cleanedDescription || "No description provided.";

  card.append(topRow, titleEl, descEl);

  // Labels
  const labels = Array.isArray(issue.labels) ? issue.labels.filter(Boolean) : [];
  if (labels.length > 0) {
    const labelsWrap = document.createElement("div");
    labelsWrap.className = "issue-labels";
    labels.slice(0, 8).forEach((labelName) => {
      const badge = document.createElement("span");
      badge.className = `label-badge label-tone-${hashLabelTone(labelName)}`;
      badge.textContent = labelName;
      labelsWrap.appendChild(badge);
    });
    card.appendChild(labelsWrap);
  }

  // Footer: comments + updated date + GitHub link
  const footer = document.createElement("div");
  footer.className = "issue-card-footer";

  const meta = document.createElement("div");
  meta.className = "issue-meta";

  const commentsItem = document.createElement("span");
  commentsItem.className = "meta-item";
  const commentCount = Number.isFinite(Number(issue.comments)) ? Number(issue.comments) : 0;
  commentsItem.appendChild(createCommentIcon());
  const commentsText = document.createElement("span");
  commentsText.textContent = `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`;
  commentsItem.appendChild(commentsText);

  const updatedItem = document.createElement("span");
  updatedItem.className = "meta-item";
  updatedItem.appendChild(createClockIcon());
  const updatedText = document.createElement("span");
  updatedText.textContent = `Updated ${formatDate(issue.updated_at)}`;
  updatedItem.appendChild(updatedText);

  meta.append(commentsItem, updatedItem);
  footer.appendChild(meta);

  const safeUrl = sanitizeExternalUrl(issue.url);
  if (safeUrl) {
    const linkBtn = document.createElement("a");
    linkBtn.className = "github-link-btn";
    linkBtn.href = safeUrl;
    linkBtn.target = "_blank";
    linkBtn.rel = "noopener noreferrer";
    linkBtn.textContent = "View on GitHub";
    linkBtn.appendChild(createExternalLinkIcon());
    footer.appendChild(linkBtn);
  }

  card.appendChild(footer);
  return card;
}

function renderEmptyState() {
  const box = document.createElement("div");
  box.className = "state-box";

  const title = document.createElement("h3");
  title.className = "state-title";
  title.textContent = "No matching issues found";

  const message = document.createElement("p");
  message.className = "state-message";
  message.textContent = "Try broadening your keyword, removing a label or repository filter, or switching the issue status to All.";

  const resetAction = document.createElement("button");
  resetAction.type = "button";
  resetAction.className = "btn btn-secondary";
  resetAction.textContent = "Clear All Filters";
  resetAction.addEventListener("click", () => {
    elements.filterForm.reset();
    elements.heroKeyword.value = "";
    clearRepositoryError();
    fetchIssues(1);
  });

  box.append(title, message, resetAction);
  elements.resultsContainer.replaceChildren(box);
}

function renderErrorState(errorMessage) {
  elements.resultsMeta.hidden = true;
  elements.pagination.hidden = true;

  const isRateLimit = errorMessage.toLowerCase().includes("rate limit");
  const box = document.createElement("div");
  box.className = `state-box ${isRateLimit ? "is-rate-limit" : "is-error"}`;

  const title = document.createElement("h3");
  title.className = "state-title";
  title.textContent = isRateLimit ? "GitHub API Rate Limit Reached" : "Unable to Load Issues";

  const message = document.createElement("p");
  message.className = "state-message";
  message.textContent = isRateLimit
    ? `${errorMessage} Please wait a minute before retrying, or configure a GITHUB_TOKEN in the backend .env file for higher limits.`
    : errorMessage;

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn-secondary";
  retryBtn.textContent = "Try Again";
  retryBtn.addEventListener("click", () => {
    fetchIssues(state.page);
  });

  box.append(title, message, retryBtn);
  elements.resultsContainer.replaceChildren(box);
}

function hasNextPage() {
  const effectiveTotal = Math.min(state.totalCount, GITHUB_SEARCH_RESULT_CAP);
  return state.page * state.perPage < effectiveTotal;
}

function updatePagination() {
  const effectiveTotal = Math.min(state.totalCount, GITHUB_SEARCH_RESULT_CAP);
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / state.perPage));

  elements.pageIndicator.textContent = `Page ${state.page} of ${totalPages}`;
  elements.totalCountBadge.textContent = `${state.totalCount.toLocaleString()} ${state.totalCount === 1 ? "issue" : "issues"}`;

  elements.prevPageBtn.disabled = state.page <= 1;
  elements.nextPageBtn.disabled = !hasNextPage();
  elements.pagination.hidden = false;
}

function cleanDescription(raw) {
  if (typeof raw !== "string") return "";
  const compact = raw.replace(/\s+/g, " ").trim();
  if (!compact) return "";
  return compact.length > 240 ? `${compact.slice(0, 237)}...` : compact;
}

function formatDate(isoString) {
  if (!isoString) return "recently";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "recently";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function sanitizeExternalUrl(url) {
  if (typeof url !== "string" || !url.trim()) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function hashLabelTone(label) {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) % 5;
  }
  return Math.abs(hash);
}

function createSvgElement(viewBox, children) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("icon-sm");
  children.forEach((child) => svg.appendChild(child));
  return svg;
}

function createCommentIcon() {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z");
  return createSvgElement("0 0 24 24", [path]);
}

function createClockIcon() {
  const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circle.setAttribute("cx", "12");
  circle.setAttribute("cy", "12");
  circle.setAttribute("r", "10");
  const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  poly.setAttribute("points", "12 6 12 12 16 14");
  return createSvgElement("0 0 24 24", [circle, poly]);
}

function createExternalLinkIcon() {
  const p1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p1.setAttribute("d", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6");
  const p2 = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  p2.setAttribute("points", "15 3 21 3 21 9");
  const p3 = document.createElementNS("http://www.w3.org/2000/svg", "line");
  p3.setAttribute("x1", "10");
  p3.setAttribute("y1", "14");
  p3.setAttribute("x2", "21");
  p3.setAttribute("y2", "3");
  return createSvgElement("0 0 24 24", [p1, p2, p3]);
}

document.addEventListener("DOMContentLoaded", init);
