from typing import List, Literal, Optional

from fastapi import APIRouter, HTTPException, Query

from backend.app.services.github_service import (
    search_github_issues,
    GitHubAPIError
)


router = APIRouter(
    prefix="/api/issues",
    tags=["Issues"]
)


@router.get("/search")
async def search_issues(

    language: Optional[List[str]] = Query(default=None),
    label: Optional[str] = None,
    keyword: Optional[str] = None,

    state: Literal["open", "closed", "all"] = "open",

    repository: Optional[str] = Query(
        default=None,
        pattern=r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$"
    ),

    sort: Literal["updated", "created", "comments"] = "updated",

    order: Literal["asc", "desc"] = "desc",

    per_page: int = Query(default=10, ge=1, le=30),

    page: int = Query(default=1, ge=1)

):

    try:

        result = await search_github_issues(
            language=language,
            label=label,
            keyword=keyword,
            state=state,
            repository=repository,
            sort=sort,
            order=order,
            per_page=per_page,
            page=page
        )

        return {
            "success": True,
            "message": "Issues retrieved successfully",
            "data": result
        }

    except GitHubAPIError as error:

        raise HTTPException(
            status_code=error.status_code,
            detail=error.message
        )