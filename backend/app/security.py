"""Keeps other websites out. There is no sign-in, so only Accountable's own pages are answered."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

THIS_COMPUTER = ("localhost", "127.0.0.1")


def _is_our_own(request: Request) -> bool:
    # A website can point its own address at this computer, but the Host header gives it away.
    if request.url.hostname not in THIS_COMPUTER:
        return False
    # Browsers say which site a request comes from. Other programs, such as the tests, don't.
    return request.headers.get("sec-fetch-site", "none") in ("same-origin", "none")


def refuse_other_websites(app: FastAPI) -> None:
    @app.middleware("http")
    async def check_source(request: Request, call_next):
        if _is_our_own(request):
            return await call_next(request)
        message = "Accountable only answers its own pages on this computer."
        return JSONResponse({"message": message, "fields": {}}, 403)
