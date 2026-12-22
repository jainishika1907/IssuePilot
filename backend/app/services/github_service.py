import os

import httpx
from dotenv import load_dotenv

load_dotenv()

GITHUB_API_URL = "https://api.github.com"

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")


async def search_github_issues(
    language: str = None,
    label: str = None,
    keyword: str = None,
    per_page: int = 10,
    page: int = 1
):

    # Step 1: Prepare the search query
    query_parts = ["is:issue", "is:open"]

    if language:
        query_parts.append(f"language:{language}")

    if label:
        query_parts.append(f'label:"{label}"')

    if keyword:
        query_parts.append(keyword)

    query = " ".join(query_parts)

    # Step 2: Prepare request parameters
    params = {
        "q": query,
        "per_page": per_page,
        "page": page,
        "sort": "updated",
        "order": "desc"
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
        raise Exception("GitHub API request timed out.")

    except httpx.HTTPStatusError as error:
        status_code = error.response.status_code

        if status_code == 403:
            raise Exception(
                "GitHub API rate limit or access restriction reached."
            )

        if status_code == 422:
            raise Exception("Invalid GitHub search query.")

        raise Exception(
            f"GitHub API returned status code {status_code}."
        )

    except httpx.RequestError:
        raise Exception("Unable to connect to GitHub.")

    # Step 5: Extract and clean issue information
    issues = []

    for item in data.get("items", []):

        # Exclude pull requests
        if "pull_request" in item:
            continue

        repository_url = item.get("repository_url", "")
        repository_name = "/".join(repository_url.rstrip("/").split("/")[-2:])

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
            "updated_at": item.get("updated_at")
        }

        issues.append(issue)

    # Step 6: Return structured information
    return {
        "total_count": data.get("total_count", 0),
        "page": page,
        "per_page": per_page,
        "issues": issues
    }
    