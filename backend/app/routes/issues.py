from fastapi import APIRouter, HTTPException, Query

from backend.app.services.github_service import search_github_issues


router = APIRouter(
    prefix="/api/issues",
    tags=["Issues"]
)


@router.get("/search")
async def search_issues(
    language: str = None,
    label: str = None,
    keyword: str = None,
    per_page: int = Query(default=10, ge=1, le=30),
    page: int = Query(default=1, ge=1)
):

    try:
        result = await search_github_issues(
            language=language,
            label=label,
            keyword=keyword,
            per_page=per_page,
            page=page
        )

        return {
            "success": True,
            "message": "Issues retrieved successfully",
            "data": result
        }

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )