import os
import secrets
import time
from collections import defaultdict, deque

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import rag

load_dotenv()

API_TOKEN = os.getenv("API_TOKEN", "")
EXTENSION_ID = os.getenv("EXTENSION_ID", "")  
HOST = "127.0.0.1" 
PORT = int(os.getenv("PORT", "8000"))



if len(API_TOKEN) < 16:
    raise SystemExit("Set API_TOKEN in backend/.env (16+ random characters). See README.")

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

origins = [f"chrome-extension://{EXTENSION_ID}"] if EXTENSION_ID else []
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["POST"],
    allow_headers=["Content-Type", "X-API-Token"],
)

_hits: dict = defaultdict(deque)
LIMIT_PER_MIN = 10


def rate_limit(request: Request):
    now = time.time()
    q = _hits[request.client.host if request.client else "local"]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= LIMIT_PER_MIN:
        raise HTTPException(429, "Too many requests. Wait a minute.")
    q.append(now)


def check_token(x_api_token: str = Header(default="")):
    if not secrets.compare_digest(x_api_token, API_TOKEN):
        raise HTTPException(401, "Invalid token.")


class SummarizeReq(BaseModel):
    url: str = Field(max_length=300)


class AskReq(BaseModel):
    url: str = Field(max_length=300)
    question: str = Field(min_length=1, max_length=500)


def _call(fn, *args):
    try:
        return {"result": fn(*args)}
    except rag.VideoError as e:
        raise HTTPException(400, str(e))
    except Exception:
        raise HTTPException(500, "Something went wrong on the server.")


@app.post("/summarize", dependencies=[Depends(rate_limit), Depends(check_token)])
def summarize(req: SummarizeReq):
    return _call(rag.summarize, req.url)


@app.post("/ask", dependencies=[Depends(rate_limit), Depends(check_token)])
def ask(req: AskReq):
    return _call(rag.ask, req.url, req.question)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=HOST, port=PORT)
