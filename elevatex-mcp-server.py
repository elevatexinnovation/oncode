import json
import os
import httpx
from fastmcp import FastMCP
from fastmcp.server.providers.openapi import MCPType

BASE_URL = os.environ.get("ELEVATEX_API_URL", "http://127.0.0.1:8000")
INCLUDED = {
    "GET /api/about/",
    "GET /api/contact/",
    "POST /api/contact/submit/",
    "GET /api/courses/",
    "GET /api/courses/categories/",
    "GET /api/courses/{id}/",
    "POST /api/courses/enquiry/",
    "GET /api/faq/",
    "GET /api/gallery/",
    "GET /api/gallery/{id}/",
    "GET /api/homepage/",
    "GET /api/insights/",
    "GET /api/insights/{id}/",
    "GET /api/portfolio/",
    "GET /api/services/",
    "GET /api/services/industry/",
    "GET /api/services/industry/{id}/",
    "GET /api/services/{id}/",
    "GET /api/success-stories/",
    "GET /api/success-stories/{id}/",
    "GET /api/teams/",
    "GET /api/teams/members/{id}/",
    "GET /api/testimonials/",
    "GET /api/webinars/",
    "GET /api/webinars/{id}/",
    "POST /api/webinars/inquiry/",
}

spec_resp = httpx.get(f"{BASE_URL}/api/schema/?format=json")
spec = spec_resp.json()
client = httpx.AsyncClient(base_url=BASE_URL, timeout=30)


def route_filter(route, mcp_type):
    key = f"{route.method.upper()} {route.path}"
    if key in INCLUDED:
        return None
    return MCPType.EXCLUDE


mcp = FastMCP.from_openapi(
    openapi_spec=spec,
    client=client,
    name="ElevateX API MCP",
    route_map_fn=route_filter,
)

if __name__ == "__main__":
    mcp.run(transport="stdio")
