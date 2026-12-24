import os

import httpx
from dotenv import load_dotenv

load_dotenv()

GITHUB_API_URL = "https://api.github.com"
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")


class GitHubAPIError(Exception):
    """Custom exception for GitHub API errors."""

    def __init__(self, message, status_code=502):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _normalize_languages(language):
    """Normalize single, comma-separated, or list language inputs into unique values."""
    if not language:
        return []

    raw_items = [language] if isinstance(language, str) else list(language)
    normalized = []
    seen = set()

    for item in raw_items:
        if not item:
            continue
        for part in str(item).split(","):
            cleaned = part.strip()
            if cleaned and cleaned.lower() not in seen:
                seen.add(cleaned.lower())
                normalized.append(cleaned)

    return normalized


def _format_language_qualifier(lang: str) -> str:
    """Format a single language qualifier for GitHub's search query syntax."""
    if " " in lang:
        return f'language:"{lang}"'
    return f"language:{lang}"


async def search_github_issues(
    language=None,
    label=None,
    keyword=None,
    state="open",
    repository=None,
    sort="updated",
    order="desc",
    per_page=10,
    page=1
):

    # Step 1: Build the GitHub search query
    query_parts = ["is:issue"]

    if state != "all":
        query_parts.append(f"is:{state}")

    languages = _normalize_languages(language)
    for lang in languages:
        # GitHub's Search Issues API evaluates repeated language: qualifiers as OR
        query_parts.append(_format_language_qualifier(lang))

    if label:
        query_parts.append(f'label:"{label}"')

    if keyword:
        query_parts.append(keyword)

    if repository:
        query_parts.append(f"repo:{repository}")

    query = " ".join(query_parts)

    # Step 2: Prepare request parameters
    params = {
        "q": query,
        "per_page": per_page,
        "page": page,
        "sort": sort,
        "order": order
    }

    # Step 3: Prepare request headers
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
    }

    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"

    # Step 4: Send request to GitHub
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:

            response = await client.get(
                f"{GITHUB_API_URL}/search/issues",
                params=params,
                headers=headers
            )

            response.raise_for_status()
            data = response.json()

    except httpx.TimeoutException:
        raise GitHubAPIError(
            "GitHub API request timed out.",
            504
        )

    except httpx.HTTPStatusError as error:

        status_code = error.response.status_code

        if status_code == 401:
            raise GitHubAPIError(
                "GitHub authentication failed. Check your token.",
                502
            )

        if status_code == 403:
            remaining = error.response.headers.get(
                "X-RateLimit-Remaining"
            )

            if remaining == "0":
                message = "GitHub API rate limit exceeded."
            else:
                message = "GitHub denied the request."

            raise GitHubAPIError(message, 502)

        if status_code == 422:
            raise GitHubAPIError(
                "Invalid GitHub search query.",
                400
            )

        raise GitHubAPIError(
            f"GitHub API returned status code {status_code}.",
            502
        )

    except httpx.RequestError:
        raise GitHubAPIError(
            "Unable to connect to GitHub.",
            502
        )

    # Step 5: Extract and clean issue information
    issues = []

    for item in data.get("items", []):

        # Exclude pull requests
        if "pull_request" in item:
            continue

        repository_url = item.get("repository_url", "")

        repository_name = "/".join(
            repository_url.rstrip("/").split("/")[-2:]
        )

        issue = {
            "id": item.get("id"),
            "number": item.get("number"),
            "title": item.get("title"),
            "description": item.get("body"),
            "url": item.get("html_url"),
            "state": item.get("state"),
            "repository": repository_name,
            "labels": [
                label_item["name"]
                for label_item in item.get("labels", [])
            ],
            "created_at": item.get("created_at"),
            "updated_at": item.get("updated_at"),
            "comments": item.get("comments")
        }

        issues.append(issue)

    # Step 6: Return structured response
    return {
        "total_count": data.get("total_count", 0),
        "incomplete_results": data.get("incomplete_results", False),
        "page": page,
        "per_page": per_page,
        "issues": issues
    }