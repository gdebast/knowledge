# Pellet tracker: build a Home Assistant app with FastAPI and React

A step-by-step tutorial. You build a small web app that stores pellet inventory records (a date and a number of bags), draws the inventory over time as a chart, and lets you add records. It runs as an **app** (called an *add-on* before 2026) inside Home Assistant (HA), so it appears in the sidebar of the web UI and of the phone app.

The project is also a learning vehicle. Each chapter points to your own notes when you already know the topic, and explains the topic in the text when you do not (mostly Python, FastAPI, Docker and HA).

---

## 0. How to use this tutorial

### 0.1 What you will have at the end

```
 Phone app / Browser
        |  (same HA login as always; Nabu Casa when you are away)
        v
 +--------------------- your HA device ---------------------+
 |  Home Assistant Core                                      |
 |     |  ingress (HA forwards the request, adds the login)  |
 |     v                                                     |
 |  +--------- your app (one Docker container) ----------+   |
 |  |  FastAPI  -- serves -->  React build (static files)|   |
 |  |     |                                              |   |
 |  |     +--> SQLite file in /data (later: Postgres)    |   |
 |  +------------------------------------------------+---+   |
 |                                                   |       |
 |  sensor.pellet_bags  <--- (optional) REST ---------+       |
 +-----------------------------------------------------------+
```

Stack: Python + FastAPI + SQLAlchemy + SQLite (backend), React + TypeScript + Vite + TanStack Query + Recharts (frontend), `pytest` and Playwright component tests (tests).

### 0.2 Milestones

Every milestone ends with a **Checkpoint**: a short list that must be true before you move on. If a checkpoint fails, fix it there. Do not carry the problem forward.

| # | Milestone | You are done when |
|---|---|---|
| 0 | Dev environment and walking skeleton | A trivial page shows up through ingress in a local HA |
| 1 | Backend | The API passes your manual checklist and `pytest` |
| 2 | Frontend | The UI works against the real backend and the Playwright component tests are green |
| 3 | Package as one container | The built app works behind a fake ingress, and an end-to-end test passes |
| 4 | Run in the local HA dev instance | The panel works inside a real (local) HA |
| 5 | Production on your Nabu Casa device | The panel works on web and phone, with your real data |
| 6 | Publish `sensor.pellet_bags` (optional) | The sensor updates when you add a record |
| 7 | Swap SQLite for Postgres (optional) | The same tests pass on Postgres and your data is migrated |
| 8 | Quality and maintenance | One command runs all tests; backup and update flow are tested |
| 9 | Growing the project | You have a design sketch for the next feature |

Milestones 0 to 5 are the core. 6 to 9 are independent and can be done in any order.

### 0.3 Chapter template and conventions

Each chapter has: **Goal**, **Your notes** (what you already know), **Missing knowledge** (explained here), **Steps**, **Checkpoint**.

**Your notes.** All references are relative to the root of your knowledge base:

`KB = E:\Users\gdb\Knowledge\SoftwareEngineer`

A reference looks like this: `📚 React/React.md › Handling side effects (L1164)`. `L1164` is the line of the heading, the same convention as your `_index/concepts.md`. Line numbers shift when you edit your notes, so search for the heading if it moved.

**Commands.** You are on Windows. Commands work in PowerShell unless noted. Where Linux/macOS differs, both are shown. In PowerShell, `curl` is an alias of another command, so this tutorial writes `curl.exe`.

**Names.** Home Assistant renamed *add-ons* to *apps*. The 2026 docs and UI say **apps**; older articles and the HA folder names in old posts say add-ons. The tutorial says "app".

### 0.4 What was verified, and what was not

The code in this tutorial was run before being written here:

- Backend: 17 `pytest` tests pass on SQLite and on PostgreSQL 16, the API was exercised with `curl`, the SQLite to Postgres migration script was run (Python 3.13, FastAPI 0.168, SQLAlchemy 2.1, psycopg 3.3).
- Frontend: the production build succeeds, and 8 Playwright component tests pass (React 19, Vite 8, Recharts 3, Playwright 1.62.1).
- End to end: a Playwright test passes against the built app, directly and behind a fake ingress that mimics the HA sub-path. A control run with an absolute URL fails, which proves the test catches the classic ingress bug.

**Not executed by the author** (written from the official HA docs, so expect small differences): the Dockerfile build, everything inside a real HA (devcontainer, local apps, ingress, Supervisor token, the sensor, automations), Alembic, and the GitHub Actions file. These steps carry a ⚠ marker. When a ⚠ step disagrees with what you see, trust the current HA docs listed in Appendix E and tell me, and I will fix the tutorial.

---

## 1. Concepts you need first

### 1.1 Home Assistant vocabulary

| Term | Meaning here |
|---|---|
| **App** (add-on) | A Docker container that HA OS runs for you, described by a `config.yaml` and a `Dockerfile` |
| **Local app** | An app you copy to the device yourself instead of installing it from a store |
| **Supervisor** | The HA OS service that builds, starts and stops apps, and injects their environment |
| **Ingress** | HA forwards browser requests for the panel to your container. The browser only knows the HA address; HA has already checked the login |
| **Entity / sensor** | A named value in HA (`sensor.pellet_bags` = 42) that dashboards and automations can use. Milestone 6 only |
| **Long-lived token** | A password-like string you create in your HA profile so an external program can call the HA API. You do not need one in this tutorial |
| **Supervisor token** | A token HA injects in your app as `SUPERVISOR_TOKEN`, to call the HA API from inside the app. Milestone 6 only |

Two different REST APIs exist, do not mix them up: **your** FastAPI (`/api/records`, used by your React code through ingress) and **HA's** API (`/api/states/...`, used by your Python code in milestone 6).

### 1.2 Python for a TypeScript developer

📚 Closest notes: `Typescript/Typescript.md › Getting Started` (L4), `› Classes` (L381), `› Decorators` (L1236), `› Modules` (L1498), `› throw-try-catch` (L320).

You know the concepts; only the syntax changes. Keep this table open during milestone 1.

| TypeScript | Python | Note |
|---|---|---|
| `const x = 1` | `x = 1` | No keyword. Names are `snake_case`, classes `PascalCase` |
| `{ a: 1 }` object | `{"a": 1}` dict | Access with `d["a"]`, not `d.a` |
| `[1, 2]` array | `[1, 2]` list | `len(xs)`, `xs.append(3)` |
| `null` / `undefined` | `None` | Compare with `is None`, not `== None` |
| `true` / `false` | `True` / `False` | Capital first letter |
| `` `Hi ${name}` `` | `f"Hi {name}"` | f-string |
| `x => x * 2` | `lambda x: x * 2` | One expression only; use `def` for more |
| `xs.map(f)` | `[f(x) for x in xs]` | List comprehension |
| `{ ... }` blocks | indentation | 4 spaces. The indentation **is** the block |
| `import { a } from "./m"` | `from .m import a` | The dot means "same package" |
| `try / catch (e)` | `try / except ValueError as e` | `raise` instead of `throw` |
| `interface User { id: number }` | `class User(BaseModel): id: int` | Pydantic: types **checked at runtime** |
| `a?: string` | `a: str \| None = None` | |
| `async/await` | `async def` / `await` | FastAPI also accepts plain `def` (runs it in a thread pool). This tutorial uses plain `def` for database code |
| `@Decorator` | `@decorator` | A function that wraps a function. FastAPI routes are decorators: `@router.get("")` |
| `npm` + `package.json` | `pip` + `requirements.txt` | |
| `node_modules/` | virtual environment `.venv/` | Per-project packages; you activate it in the terminal |
| `tsc` types erased | type hints ignored by Python itself | Only libraries (Pydantic, FastAPI, SQLAlchemy) read them at runtime |

Three things that surprise TS developers:

1. **Type hints are not enforced by Python.** `def f(x: int)` accepts a string. Pydantic and FastAPI are what turn hints into validation.
2. **Mutable default arguments are shared.** Never write `def f(items=[])`. Use `None`, then create the list inside.
3. **A file is a module, a folder with `__init__.py` is a package.** `app/__init__.py` (empty) is why `from app.db import Base` works.

Set up Python itself (once):

```powershell
py --version                  # Python 3.12 or newer. 3.13 was used for this tutorial
py -m venv .venv              # create the virtual environment in the current folder
.venv\Scripts\Activate.ps1    # activate it (prompt shows (.venv)). Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

If PowerShell refuses to run the activation script: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### 1.3 FastAPI in ten minutes

📚 Closest notes: `Typescript/Typescript.md › NodeJs and Typescript` (L1888), `› Adding endpoints` (L1957), `› Testing the Server` (L2037): the same idea as an Express server.

FastAPI is a Python web framework where **you declare the shape of requests and responses with types, and it validates and documents them for you**.

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class Item(BaseModel):
    name: str
    price: float = Field(ge=0)          # validated: must be >= 0

@app.post("/items", status_code=201)    # decorator = "this function handles POST /items"
def create_item(item: Item):            # the JSON body is parsed and validated into `item`
    return {"name": item.name}          # a dict is converted to JSON
```

What you get for free:

- A body that does not match `Item` is rejected with **HTTP 422** and a precise error message. You write no validation code.
- Interactive documentation at `/docs` (Swagger UI) and the OpenAPI schema at `/openapi.json`.
- `Depends(...)` (dependency injection): a function FastAPI calls for you and whose result it passes in. We use it to give each request a database session. It plays the role that **fixtures** play in your Playwright notes (`Playwright/Playwright.md › Fixtures`, L96).

Run a server with `uvicorn app.main:app --reload` (`app.main` = file `app/main.py`, `app` = the variable inside it, `--reload` restarts on save).

### 1.4 SQLAlchemy in five minutes

📚 Your SQL knowledge: `DataBase/PostgreSQL.md › Data types` (L352), `› Constraints` (L977), `› Sequences` (L1331).

SQLAlchemy is the Python library that talks to the database. We use its **ORM** (object-relational mapper): a Python class is a table, an instance is a row.

```python
class Record(Base):                       # table "records"
    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[dt.date]
    bags: Mapped[float]

db.add(Record(date=..., bags=3)); db.commit()        # INSERT
db.scalars(select(Record).where(Record.bags > 2))    # SELECT ... WHERE
```

A **session** is one conversation with the database: you add objects, then `commit()` makes it permanent. The same code runs on SQLite and on Postgres; only the connection URL changes (milestone 7).

### 1.5 pytest in five minutes

📚 Closest notes: `Playwright/Playwright.md › Structure of a Spec File` (L159), `› Before and After Hooks` (L189), `› Fixtures` (L96).

- A test is a function named `test_...` in a file named `test_*.py`. `assert x == y` is the whole assertion API.
- A **fixture** is a function marked `@pytest.fixture`. A test that names it as a parameter receives its value. It is the same idea as Playwright's `{ page }`.
- Run everything with `pytest`; one file with `pytest tests/test_records.py`; one test with `pytest -k "negative"`; stop at the first failure with `-x`.

---

## 2. Milestone 0: dev environment and walking skeleton

**Goal.** Before writing any real code, prove the whole path works: a container, started by HA, serving a page behind ingress. Ingress problems are the most common source of confusion, and finding them with a trivial page makes them easy to locate.

📚 Your notes: none needed. Everything here is new: Docker and HA.

### 2.1 Install the tools

| Tool | Why | Check |
|---|---|---|
| Python 3.12+ | backend | `py --version` |
| Node 22+ | frontend | `node --version` |
| Docker Desktop (WSL 2 backend) | HA dev instance and image builds | `docker version` |
| VS Code + the **Dev Containers** extension | the official HA dev environment runs in a devcontainer | |
| Git | versioning | `git --version` |
| A REST client in VS Code (for example the *REST Client* extension) | manual API tests in milestone 1 | |

### 2.2 Create the project folder

The project root **is** the app folder (HA looks for `config.yaml` at the root of the repository). Everything lives in one repo:

```
pellet-tracker/
  config.yaml            <- describes the app to HA (milestone 3)
  Dockerfile             <- builds the container (milestone 3)
  backend/               <- Python (milestone 1)
  frontend/              <- React (milestone 2)
  tools/                 <- helper scripts
  .devcontainer/         <- HA dev environment (milestone 4)
```

```powershell
mkdir pellet-tracker; cd pellet-tracker; git init
```

Add this `.gitignore`:

**`.gitignore`**

```text
node_modules/
dist/
.venv/
__pycache__/
*.db
test-results/
playwright-report/
.data/
```

### 2.3 The walking skeleton ⚠

Create `hello.py`. It is a page that shows the IP address of the caller and the `X-Ingress-Path` header that ingress adds:

**`hello.py`**

```python
"""Walking skeleton: a page that shows what Home Assistant ingress sends us."""
from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = (
            "<h1>Hello from my app</h1>"
            f"<p>Caller IP (should be 172.30.32.2): {self.client_address[0]}</p>"
            f"<p>X-Ingress-Path: {self.headers.get('X-Ingress-Path')}</p>"
            f"<p>Path received: {self.path}</p>"
        ).encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)


HTTPServer(("0.0.0.0", 8099), Handler).serve_forever()
```

Create a temporary `Dockerfile`, to be replaced in milestone 3:

```dockerfile
FROM python:3.13-slim
ARG BUILD_VERSION
ARG BUILD_ARCH
LABEL io.hass.version="${BUILD_VERSION}" io.hass.type="app" io.hass.arch="${BUILD_ARCH}"
COPY hello.py /hello.py
EXPOSE 8099
CMD ["python", "/hello.py"]
```

And the `config.yaml`. Every key is explained in Appendix B:

**`config.yaml`**

```yaml
name: Pellet tracker
version: "0.1.0"
slug: pellet_tracker
description: Track the pellet bag inventory over time
arch:
  - aarch64
  - amd64
startup: application
boot: auto
ingress: true
ingress_port: 8099
panel_icon: mdi:fire
panel_title: Pellets
```

You now have the pieces. The next step needs a running HA, which is milestone 4. To avoid reading about it twice, do **section 6.1 to 6.4 now** (set up the devcontainer and start the dev HA), install this skeleton as a local app, then come back here for the checkpoint.

### Checkpoint 0

- [ ] The app appears under the local apps in your dev HA, and starts.
- [ ] "Show in sidebar" is on, and the panel shows "Hello from my app".
- [ ] The page shows `172.30.32.2` as the caller IP. This is the ingress gateway; milestone 3 uses it as a security rule.
- [ ] `X-Ingress-Path` is a long path containing a random token. This is why the frontend must use relative URLs (milestone 2).

---

## 3. Milestone 1: backend with manual tests

**Goal.** A REST API to create, read, update and delete records, validated, tested manually and with `pytest`. No HA and no frontend involved: you develop it like any Python web service.

📚 Your notes: `Typescript/Typescript.md › NodeJs and Typescript › Adding endpoints` (L1957) for the REST mental model; `DataBase/PostgreSQL.md › Data types` (L352) and `› PRIMARY KEY constraint` (L1109) for the table; `Typescript/Typescript.md › Object types` (L113) for the shape of a record.

### 3.1 Design first: the data and the API contract

A record is **a date and a number of bags**. Inventory is constant between two records, so the chart will be a step line.

Decisions, with reasons:

- `bags` is a `float`, not an `int`: you may count half bags. Never negative.
- Several records on the same day are allowed. Order is `date`, then `id`.
- Dates are `YYYY-MM-DD` strings in the API (ISO 8601), a `date` column in the database. No time of day, so no time-zone bugs.
- All routes start with `/api`, so they never collide with the static files that serve the React app.

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/records?date_from=&date_to=` | | 200 list, sorted by date then id | 422 bad date |
| `POST /api/records` | `{date, bags}` | 201 created record | 422 invalid |
| `POST /api/records/bulk` | list of `{date, bags}` | 201 list | 422 invalid |
| `PUT /api/records/{id}` | `{date, bags}` | 200 updated record | 404, 422 |
| `DELETE /api/records/{id}` | | 204 | 404 |
| `GET /api/health` | | 200 `{status: ok}` | |

`PUT` replaces the whole record. For a two-field record this is fine. For bigger objects, whole-document `PUT` can overwrite a concurrent change; your lab file `_lab/src/concepts/lost-update-whole-document-put.ts` explores this problem.

### 3.2 Project setup

```powershell
cd pellet-tracker
mkdir backend; cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
mkdir app, tests, scripts, http
New-Item app\__init__.py -ItemType File
```

**`backend/requirements.txt`**

```text
fastapi>=0.115
uvicorn[standard]>=0.30
sqlalchemy>=2.0
httpx>=0.27
```

**`backend/requirements-dev.txt`**

```text
-r requirements.txt
pytest>=8
httpx2>=2
```

`httpx2` is needed by FastAPI's test client in recent versions (without it you get a deprecation warning).

**`backend/pytest.ini`**

```ini
[pytest]
pythonpath = .
testpaths = tests
```

```powershell
pip install -r requirements-dev.txt
```

### 3.3 Configuration and database

**`backend/app/config.py`**

```python
import os

# Where the data lives. SQLite for now; a Postgres URL later (milestone 7).
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./pellets.db")

# Folder with the built React app. Only mounted if it exists.
STATIC_DIR = os.getenv("STATIC_DIR", "static")

# Inside the HA app we only accept requests coming from the ingress gateway.
INGRESS_ONLY = os.getenv("INGRESS_ONLY", "false").lower() == "true"
INGRESS_GATEWAY = "172.30.32.2"
```

`os.getenv("NAME", default)` reads an environment variable, with a default. All the differences between your PC, the container and later Postgres go through environment variables.

**`backend/app/db.py`**

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import DATABASE_URL

# SQLite refuses to be used from several threads unless told otherwise.
# FastAPI runs "def" endpoints in a thread pool, so we turn the check off.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: one database session per request."""
    with SessionLocal() as db:
        yield db
```

Three things to understand in this file:

- `engine` is the connection pool to the database.
- `get_db` is a **generator dependency**: code before `yield` runs when a request starts, code after it (the `with` block closing) runs when it ends. Every request gets its own session, closed afterwards.
- `Base` is the parent class of all tables.

**`backend/app/models.py`**

```python
import datetime as dt

from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class Record(Base):
    __tablename__ = "records"

    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[dt.date] = mapped_column(index=True)
    bags: Mapped[float]
```

`Mapped[dt.date]` is a type hint that SQLAlchemy reads to choose the column type (`DATE`). `Mapped[float]` gives a floating-point column, and `index=True` on `date` creates an index because you will filter and sort by it.

### 3.4 Schemas, routes, application

The **model** (database table) and the **schema** (what the API accepts and returns) are separate classes on purpose. The client must not be able to set `id`, and you may later add database columns that you do not want to expose.

**`backend/app/schemas.py`**

```python
import datetime as dt

from pydantic import BaseModel, ConfigDict, Field


class RecordIn(BaseModel):
    """What the client sends (no id)."""

    date: dt.date
    bags: float = Field(ge=0, description="Number of pellet bags in stock")


class RecordOut(RecordIn):
    """What the API returns (with id)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
```

`Field(ge=0)` means "greater or equal to 0". `from_attributes=True` lets Pydantic read a SQLAlchemy object directly.

**`backend/app/routes.py`**

```python
import datetime as dt
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import Record
from .schemas import RecordIn, RecordOut

router = APIRouter(prefix="/api/records", tags=["records"])

DbSession = Annotated[Session, Depends(get_db)]


@router.get("", response_model=list[RecordOut])
def list_records(
    db: DbSession,
    date_from: dt.date | None = None,
    date_to: dt.date | None = None,
):
    stmt = select(Record).order_by(Record.date, Record.id)
    if date_from:
        stmt = stmt.where(Record.date >= date_from)
    if date_to:
        stmt = stmt.where(Record.date <= date_to)
    return db.scalars(stmt).all()


@router.post("", response_model=RecordOut, status_code=201)
def create_record(payload: RecordIn, db: DbSession):
    record = Record(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.post("/bulk", response_model=list[RecordOut], status_code=201)
def create_records_bulk(payloads: list[RecordIn], db: DbSession):
    records = [Record(**p.model_dump()) for p in payloads]
    db.add_all(records)
    db.commit()
    for r in records:
        db.refresh(r)
    return records


@router.put("/{record_id}", response_model=RecordOut)
def update_record(record_id: int, payload: RecordIn, db: DbSession):
    record = db.get(Record, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    record.date = payload.date
    record.bags = payload.bags
    db.commit()
    db.refresh(record)
    return record


@router.delete("/{record_id}", status_code=204)
def delete_record(record_id: int, db: DbSession):
    record = db.get(Record, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return Response(status_code=204)
```

Read the file top to bottom once. Points worth noticing:

- `response_model=RecordOut` filters what is returned through the schema.
- `DbSession = Annotated[Session, Depends(get_db)]` is an alias, so each route just declares `db: DbSession`.
- `date_from: dt.date | None = None` in a `GET` function becomes an optional **query parameter**, converted and validated by FastAPI.
- `HTTPException(404)` is how you return an error response.

**`backend/app/main.py`**

```python
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import INGRESS_GATEWAY, INGRESS_ONLY, STATIC_DIR
from .db import Base, engine
from .routes import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once at startup: create the tables if they do not exist yet.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Pellet tracker", lifespan=lifespan)


@app.middleware("http")
async def ingress_only(request: Request, call_next):
    if INGRESS_ONLY and (request.client is None or request.client.host != INGRESS_GATEWAY):
        return JSONResponse({"detail": "Forbidden"}, status_code=403)
    return await call_next(request)


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(router)

# Must stay LAST: the "/" mount catches everything not matched above.
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
```

Notes:

- `lifespan` runs once at startup and creates the table if it does not exist (`create_all`).
- The `ingress_only` middleware does nothing on your PC (`INGRESS_ONLY` is false). Inside HA (milestone 3) it rejects every caller except the ingress gateway, as the HA docs require.
- The static files mount is **last** on purpose. A mount on `/` catches every path not matched before it.

### 3.5 Run it

```powershell
uvicorn app.main:app --reload
```

Open `http://localhost:8000/docs`. A file `pellets.db` appears in the `backend` folder: that is your SQLite database.

### 3.6 Manual testing

Manual testing comes first, as planned. Do these four checks, and **write down what you see**; they become your regression checklist.

**A. Swagger UI** (`http://localhost:8000/docs`): open `POST /api/records` → *Try it out* → run `{"date": "2026-01-10", "bags": 40}`. Expect 201 and a body with `id: 1`.

**B. A `.http` file** you can replay (VS Code REST Client):

**`backend/http/records.http`**

```http
### Variables
@base = http://localhost:8000

### Health
GET {{base}}/api/health

### List
GET {{base}}/api/records

### Create
POST {{base}}/api/records
Content-Type: application/json

{ "date": "2026-01-10", "bags": 40 }

### Update (change the id)
PUT {{base}}/api/records/1
Content-Type: application/json

{ "date": "2026-01-10", "bags": 38.5 }

### Delete (change the id)
DELETE {{base}}/api/records/1
```

**C. `curl.exe`** (the same thing, scriptable):

```powershell
curl.exe -X POST http://localhost:8000/api/records -H "Content-Type: application/json" -d "{\"date\":\"2026-01-10\",\"bags\":40}"
curl.exe http://localhost:8000/api/records
```

**D. The manual checklist.** Tick each line:

- [ ] `GET /api/records` on an empty database returns `[]`
- [ ] POST a valid record: 201, with an `id`
- [ ] POST `bags: -1`: 422
- [ ] POST `date: "banana"`: 422
- [ ] POST without `bags`: 422
- [ ] POST three records out of date order; GET returns them sorted by date
- [ ] PUT an existing id: 200, and the GET shows the change
- [ ] PUT id 999: 404
- [ ] DELETE an existing id: 204; the same DELETE again: 404
- [ ] Stop the server and restart it: the records are still there (the SQLite file persists)
- [ ] `GET /api/records?date_from=2026-02-01` filters correctly

### 3.7 Automated tests with pytest

Every manual check above becomes a test, so you never repeat it by hand.

**`backend/tests/conftest.py`**

```python
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app


@pytest.fixture
def client():
    # A fresh in-memory database for every test.
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # one shared connection, otherwise each connection sees its own empty memory DB
    )
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False)

    def override_get_db():
        with TestingSession() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)  # no "with": we do not want the real startup to run
    app.dependency_overrides.clear()
```

`conftest.py` is where pytest looks for shared fixtures. The `client` fixture gives each test a **fresh in-memory database**, and replaces `get_db` with `dependency_overrides`. Tests never touch `pellets.db`.

**`backend/tests/test_records.py`**

```python
def make(client, date="2026-01-10", bags=20):
    r = client.post("/api/records", json={"date": date, "bags": bags})
    assert r.status_code == 201
    return r.json()


def test_list_is_empty_at_start(client):
    r = client.get("/api/records")
    assert r.status_code == 200
    assert r.json() == []


def test_create_returns_the_record_with_an_id(client):
    created = make(client)
    assert created["id"] >= 1
    assert created["date"] == "2026-01-10"
    assert created["bags"] == 20


def test_list_is_sorted_by_date_not_by_insertion(client):
    make(client, "2026-03-01", 5)
    make(client, "2026-01-01", 30)
    make(client, "2026-02-01", 15)
    dates = [r["date"] for r in client.get("/api/records").json()]
    assert dates == ["2026-01-01", "2026-02-01", "2026-03-01"]


def test_date_filter(client):
    make(client, "2026-01-01")
    make(client, "2026-02-01")
    make(client, "2026-03-01")
    r = client.get("/api/records", params={"date_from": "2026-02-01", "date_to": "2026-02-28"})
    assert [x["date"] for x in r.json()] == ["2026-02-01"]


def test_negative_bags_is_rejected(client):
    r = client.post("/api/records", json={"date": "2026-01-10", "bags": -1})
    assert r.status_code == 422


def test_invalid_date_is_rejected(client):
    r = client.post("/api/records", json={"date": "not-a-date", "bags": 3})
    assert r.status_code == 422


def test_missing_field_is_rejected(client):
    r = client.post("/api/records", json={"date": "2026-01-10"})
    assert r.status_code == 422


def test_update(client):
    created = make(client)
    r = client.put(f"/api/records/{created['id']}", json={"date": "2026-01-11", "bags": 18.5})
    assert r.status_code == 200
    assert r.json() == {"id": created["id"], "date": "2026-01-11", "bags": 18.5}


def test_update_unknown_id_is_404(client):
    r = client.put("/api/records/999", json={"date": "2026-01-11", "bags": 1})
    assert r.status_code == 404


def test_delete(client):
    created = make(client)
    assert client.delete(f"/api/records/{created['id']}").status_code == 204
    assert client.get("/api/records").json() == []


def test_delete_unknown_id_is_404(client):
    assert client.delete("/api/records/999").status_code == 404


def test_bulk_import(client):
    payload = [{"date": "2026-01-01", "bags": 30}, {"date": "2026-01-15", "bags": 22}]
    r = client.post("/api/records/bulk", json=payload)
    assert r.status_code == 201
    assert len(r.json()) == 2
    assert len(client.get("/api/records").json()) == 2


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
```

```powershell
pytest            # all tests
pytest -x         # stop at the first failure
pytest -k update  # only tests with "update" in the name
```

To see a test fail, break something on purpose (for example change `ge=0` to `ge=1`) and watch which test catches it.

### 3.8 Import your existing records

Put your records in a CSV with the header `date,bags` and ISO dates (`2026-01-10`). The script reads it and posts it to the bulk endpoint. Start the server, then:

**`backend/scripts/import_csv.py`**

```python
"""Import a CSV (header: date,bags; dates as YYYY-MM-DD) through the bulk endpoint.

Usage:  python scripts/import_csv.py my_records.csv http://localhost:8000
"""
import csv
import sys

import httpx

csv_path, base_url = sys.argv[1], sys.argv[2].rstrip("/")

with open(csv_path, newline="", encoding="utf-8") as f:
    rows = [{"date": r["date"].strip(), "bags": float(r["bags"])} for r in csv.DictReader(f)]

response = httpx.post(f"{base_url}/api/records/bulk", json=rows, timeout=30)
response.raise_for_status()
print(f"Imported {len(response.json())} records")
```

```powershell
python scripts\import_csv.py my_records.csv http://localhost:8000
```

If your dates are `dd/mm/yyyy`, convert them in the script with `datetime.strptime(value, "%d/%m/%Y").date().isoformat()`.

### Checkpoint 1

- [ ] The manual checklist (3.6 D) is fully ticked.
- [ ] `pytest` passes (13 tests).
- [ ] Your real records are imported and `GET /api/records` returns them sorted.
- [ ] Commit: `git add . && git commit -m "Backend"`.

---

## 4. Milestone 2: frontend with Playwright component tests

**Goal.** A React + TypeScript UI that shows the step chart, a form to add a record and a table with delete buttons. It talks to the real backend in development and is tested at component level with Playwright.

📚 Your notes, used in this milestone:

- `Typescript/Typescript.md › Typescript projects with Vite` (L1569), `› React and Typescript` (L1677), `› Component props` (L1693), `› React UseState` (L1809)
- `React/React.md › Handling side effects & working with useEffect hook` (L1164), `› Sending Http request` (L1588), `› Handling loading state` (L1687), `› Handing http errors` (L1724), `› Building Custom React Hooks` (L1806), `› controlled component` (L468)
- `React/React.md › Tanstack Query` (L1919): GET (L1929), POST (L2076), `› Configure the retry` (L2208)
- `Playwright/Playwright.md › Setup` (L3), `› Component testing commands` (L31), `› getByRole and strict mode` (L442), `› Assertions` (L686), `› Typing and Keyboard` (L735)
- Lab: `_lab/playwright-ct.config.ts`, `_lab/tests-ct/README.md`, `_lab/src/concepts/query-default-retry.ts`

**Missing knowledge** (explained below): the **Recharts** library, and the two ingress rules for a frontend (relative URLs and a relative Vite `base`).

### 4.1 Scaffold

```powershell
cd pellet-tracker
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install @tanstack/react-query recharts
npm install -D -E @playwright/experimental-ct-react@1.62.1 @playwright/test@1.62.1
npx playwright install chromium
```

**Install both Playwright packages at the same exact version.** The component-testing package provides the `playwright` command only when its twin `@playwright/test` is present at the same version. Without that, `npm run ct` can run a different Playwright and fail with *"did not expect test() to be called here"*. Your lab pins both at 1.62.1 for the same reason.

The Vite template changes between versions. Keep the files it generated; apply only the changes shown below. Delete `src/App.css` and the `src/assets` folder.

### 4.2 The two ingress rules

Behind HA the app is served from a sub-path like `/api/hassio_ingress/<random-token>/`, which you do not know in advance. So:

1. **Vite `base` must be `"./"`**, so `index.html` references `./assets/...` and not `/assets/...`.
2. **`fetch` URLs must be relative and have no leading slash**: `fetch("api/records")`, never `fetch("/api/records")`. A leading slash means "from the root of the host" and escapes the ingress path.

**`frontend/vite.config.ts`**

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // IMPORTANT for Home Assistant ingress: the app is served from an unknown
  // sub-path, so every asset URL in index.html must be relative.
  base: "./",
  server: {
    // In dev, "api/..." is forwarded to the FastAPI server.
    proxy: { "/api": "http://localhost:8000" },
  },
});
```

In development, the proxy sends `/api/...` calls from the Vite server (`:5173`) to FastAPI (`:8000`), so the browser still sees one origin and you need no CORS configuration.

> 📚 `React/React.md › CORS` (L1624) explains the problem that this proxy avoids.

### 4.3 API client and hooks

**`frontend/src/api.ts`**

```ts
// NOTE: no leading slash! "api/records" is resolved relative to the page URL,
// which is what makes the app work behind Home Assistant ingress.
const BASE = "api/records";

export type PelletRecord = {
  id: number;
  date: string; // "YYYY-MM-DD"
  bags: number;
};

export type NewPelletRecord = Omit<PelletRecord, "id">;

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.detail ? JSON.stringify(body.detail) : `HTTP ${res.status}`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  list: () => request<PelletRecord[]>(BASE),
  create: (r: NewPelletRecord) => request<PelletRecord>(BASE, json("POST", r)),
  update: (id: number, r: NewPelletRecord) => request<PelletRecord>(`${BASE}/${id}`, json("PUT", r)),
  remove: (id: number) => request<void>(`${BASE}/${id}`, { method: "DELETE" }),
};
```

📚 `Typescript/Typescript.md › Typescript utility types` (L1231) for `Omit`. The type is named `PelletRecord` and not `Record` because `Record<K, V>` already exists in TypeScript (`› Flexible Objects with the Record Type`, L136).

`request<T>` is a small generic wrapper (📚 `› Generic Types`, L908) that turns every HTTP error into a thrown `Error` carrying the server's message. The `204 No Content` case returns `undefined` because there is no body to parse.

**`frontend/src/hooks.ts`**

```ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type NewPelletRecord } from "./api";

const KEY = ["records"];

export function useRecords() {
  return useQuery({ queryKey: KEY, queryFn: api.list });
}

export function useCreateRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (r: NewPelletRecord) => api.create(r),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
```

TanStack Query replaces the hand-written `useEffect` + `useState` + loading + error code from `React.md › Sending Http request` (L1588). A **query** reads (`useRecords`); a **mutation** writes (`useCreateRecord`, `useDeleteRecord`). After a successful write, `invalidateQueries` marks the cached list as stale so it is fetched again: the table and chart refresh by themselves.

### 4.4 The chart

**Missing knowledge: Recharts.** Recharts is a React charting library built on SVG. You compose a chart from small components: `LineChart` holds the data, `XAxis`/`YAxis` draw axes, `Line` draws the series, `Tooltip` shows values on hover, `ResponsiveContainer` makes the chart take the size of its parent. Three points matter for this project:

- A time axis is a **numeric** axis: the X value is a timestamp in milliseconds (`type="number"`, `scale="time"`) and a `tickFormatter` turns it back into a label.
- `type="stepAfter"` on the `Line` draws a step: the value stays constant until the next record, which is what inventory does.
- `ResponsiveContainer` has no size of its own. Its parent needs a height (set here) and a width. This matters in tests, see 4.7.

First the pure logic, separated from React so it is trivial to test:

**`frontend/src/chartData.ts`**

```ts
import type { PelletRecord } from "./api";

export type ChartPoint = { t: number; bags: number };

/** "2026-01-10" -> milliseconds since epoch (UTC midnight). */
export const toTime = (isoDate: string) => Date.parse(isoDate);

/**
 * Converts records to chart points sorted by time. Inventory stays constant
 * between two records, so we append a last point at `today` with the last value:
 * the step line then continues up to today.
 */
export function toChartPoints(records: PelletRecord[], today: Date = new Date()): ChartPoint[] {
  const points = records
    .map((r) => ({ t: toTime(r.date), bags: r.bags }))
    .sort((a, b) => a.t - b.t);

  const last = points.at(-1);
  const todayT = toTime(today.toISOString().slice(0, 10));
  if (last && last.t < todayT) points.push({ t: todayT, bags: last.bags });
  return points;
}

// timeZone "UTC" is needed: the timestamps are UTC midnight, and formatting
// them in a negative-offset time zone would show the previous day.
export const formatDate = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "2-digit" });
```

Why the `timeZone: "UTC"` in `formatDate`? `Date.parse("2026-01-10")` is midnight **UTC**. Formatting it in a time zone west of UTC would show the previous day. Always format and parse a date-only value in the same zone.

The extra point at "today" makes the line continue to the present, because the inventory is still the last recorded value today.

**`frontend/src/components/StockChart.tsx`**

```tsx
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PelletRecord } from "../api";
import { formatDate, toChartPoints } from "../chartData";

type Props = { records: PelletRecord[] };

export function StockChart({ records }: Props) {
  if (records.length === 0) {
    return <p>No records yet. Add your first one below.</p>;
  }

  const data = toChartPoints(records);

  return (
    <div role="img" aria-label="Pellet stock over time" style={{ width: "100%", height: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={formatDate}
          />
          <YAxis allowDecimals={false} label={{ value: "Bags", angle: -90, position: "insideLeft" }} />
          <Tooltip labelFormatter={(t) => formatDate(Number(t))} />
          <Line type="stepAfter" dataKey="bags" name="Bags" stroke="#c2410c" strokeWidth={2} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

The wrapper `div` has `role="img"` and an `aria-label`. It makes the chart addressable by `getByRole` in tests (📚 `Playwright.md › getByRole and strict mode`, L442) and is a reasonable minimum for accessibility.

### 4.5 Form, table, app

**`frontend/src/components/RecordForm.tsx`**

```tsx
import { useState, type FormEvent } from "react";
import type { NewPelletRecord } from "../api";

type Props = {
  onSubmit: (record: NewPelletRecord) => void | Promise<unknown>;
  disabled?: boolean;
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export function RecordForm({ onSubmit, disabled }: Props) {
  const [date, setDate] = useState(todayIso());
  const [bags, setBags] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = Number(bags);
    if (bags.trim() === "" || Number.isNaN(value) || value < 0) {
      setError("Enter a number of bags (0 or more).");
      return;
    }
    if (!date) {
      setError("Pick a date.");
      return;
    }
    setError(null);
    await onSubmit({ date, bags: value });
    setBags("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        Bags
        <input
          type="number"
          step="0.5"
          min="0"
          value={bags}
          onChange={(e) => setBags(e.target.value)}
        />
      </label>
      <button type="submit" disabled={disabled}>
        Add record
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
```

📚 `React/React.md › controlled component` (L468): both inputs are controlled. The number input is kept as a **string** in state and converted on submit; this avoids the cursor jumping while the user types `12.`. The error is rendered with `role="alert"`, so a test can find it with `getByRole("alert")`.

**`frontend/src/components/RecordTable.tsx`**

```tsx
import type { PelletRecord } from "../api";
import { formatDate, toTime } from "../chartData";

type Props = {
  records: PelletRecord[];
  onDelete: (id: number) => void;
};

export function RecordTable({ records, onDelete }: Props) {
  // Newest first. [...records] copies the array: sort() mutates, and props must not be mutated.
  const rows = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Bags</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>{formatDate(toTime(r.date))}</td>
            <td>{r.bags}</td>
            <td>
              <button onClick={() => onDelete(r.id)} aria-label={`Delete record of ${r.date}`}>
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

`[...records].sort(...)` copies before sorting, because `sort` mutates and props must never be mutated.

**`frontend/src/App.tsx`**

```tsx
import { RecordForm } from "./components/RecordForm";
import { RecordTable } from "./components/RecordTable";
import { StockChart } from "./components/StockChart";
import { useCreateRecord, useDeleteRecord, useRecords } from "./hooks";

export default function App() {
  const { data: records, isPending, error } = useRecords();
  const create = useCreateRecord();
  const remove = useDeleteRecord();

  return (
    <main>
      <h1>Pellet stock</h1>
      {isPending && <p>Loading...</p>}
      {error && <p role="alert">Could not load records: {error.message}</p>}
      {records && (
        <>
          <StockChart records={records} />
          <RecordForm onSubmit={(r) => create.mutateAsync(r)} disabled={create.isPending} />
          {create.error && <p role="alert">Could not save: {create.error.message}</p>}
          <RecordTable records={records} onDelete={(id) => remove.mutate(id)} />
        </>
      )}
    </main>
  );
}
```

**`frontend/src/main.tsx`**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
```

**`frontend/src/index.css`**

```css
:root { font-family: system-ui, sans-serif; }
body { margin: 0; }
main { max-width: 760px; margin: 0 auto; padding: 16px; }
form { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin: 16px 0; }
label { display: flex; flex-direction: column; font-size: 14px; gap: 4px; }
input, button { font-size: 16px; padding: 6px 8px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 6px 4px; border-bottom: 1px solid #ddd; }
[role="alert"] { color: #b91c1c; }
```

### 4.6 Run it against the real backend

Two terminals:

```powershell
# terminal 1
cd backend; .venv\Scripts\Activate.ps1; uvicorn app.main:app --reload
# terminal 2
cd frontend; npm run dev
```

Open `http://localhost:5173`. Your imported records are plotted. Add one, delete one, refresh the page: the data persists.

**Exercise (needed before production): an import button.** In production you cannot run a script against the container easily, so add a button **Import CSV** that reads a file in the browser (`FileReader` or `file.text()`), parses `date,bags` lines in TypeScript, and calls `POST api/records/bulk`. Add `bulk` to `api.ts`, a `useBulkImport` mutation to `hooks.ts`, and a component test. This is a good test of everything above.

### 4.7 Playwright component tests

📚 `Playwright/Playwright.md › Setup` (L3) and `› Component testing commands` (L31) cover running one spec or one test, `-g`, `--headed` and `page.pause()`. Your lab config is the model.

A component test mounts one component in a real browser (Chromium) and drives it with the usual Playwright locators. Network calls are replaced with `page.route`, so no backend is needed.

**`frontend/playwright-ct.config.ts`**

```ts
import { defineConfig, devices } from "@playwright/experimental-ct-react";
import react from "@vitejs/plugin-react";

export default defineConfig({
  testDir: "./tests-ct",
  reporter: "list",
  use: {
    ctPort: 3100,
    ctViteConfig: { plugins: [react()] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
```

**`frontend/playwright/index.html`**

```html
<!doctype html>
<html lang="en">
  <body>
    <div id="root"></div>
    <script type="module" src="./index.tsx"></script>
  </body>
</html>
```

`playwright/index.tsx` runs before every mount. It wraps components in a `QueryClientProvider` (the components need it) and turns **retries off**, otherwise a failing request is retried three times and your error test waits for seconds (📚 `React.md › Configure the retry`, L2208; lab `query-default-retry.ts`).

**`frontend/playwright/index.tsx`**

```tsx
import { beforeMount } from "@playwright/experimental-ct-react/hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "../src/index.css";

// Every mounted component gets a fresh QueryClient with retries disabled,
// otherwise a failing request is retried 3 times and the error state appears late.
beforeMount(async ({ App }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
});
```

Add the script to `package.json` (`"ct": "playwright test -c playwright-ct.config.ts"`), then write the tests.

**Pure function test.** No mounting at all, but the file lives in the same folder so the same runner executes it:

**`frontend/tests-ct/chartData.spec.ts`**

```ts
import { expect, test } from "@playwright/experimental-ct-react";
import { toChartPoints } from "../src/chartData";

test("sorts by date and extends the last value up to today", () => {
  const points = toChartPoints(
    [
      { id: 2, date: "2026-02-01", bags: 10 },
      { id: 1, date: "2026-01-01", bags: 30 },
    ],
    new Date("2026-03-01T12:00:00Z"),
  );

  expect(points.map((p) => p.bags)).toEqual([30, 10, 10]);
  expect(points[2].t).toBe(Date.parse("2026-03-01"));
});

test("does not add a point when the last record is today", () => {
  const points = toChartPoints([{ id: 1, date: "2026-03-01", bags: 5 }], new Date("2026-03-01T08:00:00Z"));
  expect(points).toHaveLength(1);
});
```

**The chart.** Note the fixed-width parent, required by `ResponsiveContainer`. Without it the chart can render at width 0 and the test finds no line:

**`frontend/tests-ct/StockChart.spec.tsx`**

```tsx
import { expect, test } from "@playwright/experimental-ct-react";
import { StockChart } from "../src/components/StockChart";

const records = [
  { id: 1, date: "2026-01-01", bags: 40 },
  { id: 2, date: "2026-01-20", bags: 25 },
  { id: 3, date: "2026-02-10", bags: 60 },
];

test("shows an empty state when there are no records", async ({ mount }) => {
  const component = await mount(<StockChart records={[]} />);
  await expect(component.getByText("No records yet")).toBeVisible();
});

test("draws the chart when there are records", async ({ mount }) => {
  // ResponsiveContainer takes the size of its parent, so the parent needs a width.
  const component = await mount(
    <div style={{ width: 700 }}>
      <StockChart records={records} />
    </div>,
  );

  await expect(component.getByRole("img", { name: "Pellet stock over time" })).toBeVisible();
  await expect(component.locator(".recharts-line-curve")).toBeVisible();
  // one dot per record + one for the "extended to today" point
  await expect(component.locator(".recharts-line-dots circle")).toHaveCount(4);
});
```

**The form.** A callback prop receives the submitted value, and `expect.poll` waits until it arrives (📚 `Playwright.md › Assertions`, L686):

**`frontend/tests-ct/RecordForm.spec.tsx`**

```tsx
import { expect, test } from "@playwright/experimental-ct-react";
import type { NewPelletRecord } from "../src/api";
import { RecordForm } from "../src/components/RecordForm";

test("submits the date and the number of bags", async ({ mount }) => {
  const submitted: NewPelletRecord[] = [];
  const component = await mount(<RecordForm onSubmit={(r) => void submitted.push(r)} />);

  await component.getByLabel("Date").fill("2026-02-14");
  await component.getByLabel("Bags").fill("12.5");
  await component.getByRole("button", { name: "Add record" }).click();

  await expect.poll(() => submitted).toEqual([{ date: "2026-02-14", bags: 12.5 }]);
  await expect(component.getByLabel("Bags")).toHaveValue("");
});

test("refuses an empty number of bags", async ({ mount }) => {
  const submitted: NewPelletRecord[] = [];
  const component = await mount(<RecordForm onSubmit={(r) => void submitted.push(r)} />);

  await component.getByRole("button", { name: "Add record" }).click();

  await expect(component.getByRole("alert")).toHaveText("Enter a number of bags (0 or more).");
  expect(submitted).toHaveLength(0);
});
```

**The whole app, with the API faked.** `page.route` intercepts the requests of the mounted `App`. The fake is a small in-memory database, so adding and deleting is observable. The second test checks the error state:

**`frontend/tests-ct/App.spec.tsx`**

```tsx
import { expect, test } from "@playwright/experimental-ct-react";
import type { PelletRecord } from "../src/api";
import App from "../src/App";

test("loads records, adds one and deletes one (API mocked)", async ({ mount, page }) => {
  // A tiny in-memory fake of the backend.
  let nextId = 3;
  let db: PelletRecord[] = [
    { id: 1, date: "2026-01-01", bags: 40 },
    { id: 2, date: "2026-01-20", bags: 25 },
  ];

  await page.route("**/api/records", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      const body = request.postDataJSON();
      const created = { id: nextId++, ...body };
      db = [...db, created];
      return route.fulfill({ status: 201, json: created });
    }
    return route.fulfill({ json: db });
  });
  await page.route("**/api/records/*", async (route) => {
    const id = Number(route.request().url().split("/").pop());
    db = db.filter((r) => r.id !== id);
    return route.fulfill({ status: 204 });
  });

  const component = await mount(<App />);

  await expect(component.getByRole("img", { name: "Pellet stock over time" })).toBeVisible();
  await expect(component.getByRole("row")).toHaveCount(3); // header + 2

  await component.getByLabel("Date").fill("2026-02-01");
  await component.getByLabel("Bags").fill("55");
  await component.getByRole("button", { name: "Add record" }).click();
  await expect(component.getByRole("row")).toHaveCount(4);

  await component.getByRole("button", { name: "Delete record of 2026-01-01" }).click();
  await expect(component.getByRole("row")).toHaveCount(3);
});

test("shows an error when the API is down", async ({ mount, page }) => {
  await page.route("**/api/records", (route) => route.fulfill({ status: 500, json: { detail: "boom" } }));

  const component = await mount(<App />);

  await expect(component.getByRole("alert")).toContainText("Could not load records");
});
```

```powershell
npm run ct                                      # all
npm run ct -- tests-ct/RecordForm.spec.tsx      # one file
npm run ct -- --headed -g "refuses"             # one test, visible browser
```

Component tests do not run the TypeScript compiler; run `npm run typecheck` separately (it runs `tsc -b`).

### Checkpoint 2

- [ ] `npm run dev` + the real backend: chart, add, delete all work, and data survives a page refresh.
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] `npm run ct` passes (8 tests).
- [ ] Break something on purpose (rename the "Add record" button) and see a test fail with a readable message.
- [ ] `src/api.ts` has no URL starting with `/`.
- [ ] Commit: `git add . && git commit -m "Frontend"`.

---

## 5. Milestone 3: one container, tested behind a fake ingress

**Goal.** Put backend and frontend in a **single Docker image**, and check the sub-path behaviour of ingress on your PC, without HA.

📚 Your notes: `React/React.md › Deploying React Apps › Building the App` (L1905): the `npm run build` output is a folder of static files. Nothing else here is in your notes: Docker and HA app configuration are new.

**Missing knowledge: the multi-stage Dockerfile.** A Dockerfile builds an image in layers. A *multi-stage* build uses several `FROM` blocks: stage 1 has Node and builds the React app; stage 2 is a small Python image that copies only the build output (`dist`) from stage 1. The final image has no Node and no `node_modules`.

### 5.1 The Dockerfile ⚠

Replace the skeleton `Dockerfile` with:

**`Dockerfile`**

```dockerfile
# ---- Stage 1: build the React app -------------------------------------------
FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: Python runtime (this is the image that runs on the device) -----
FROM python:3.13-slim
ARG BUILD_VERSION
ARG BUILD_ARCH
LABEL io.hass.version="${BUILD_VERSION}" io.hass.type="app" io.hass.arch="${BUILD_ARCH}"

WORKDIR /app
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
COPY --from=frontend /frontend/dist ./static

# /data is the folder Home Assistant keeps between restarts, updates and in backups.
ENV STATIC_DIR=/app/static \
    DATABASE_URL=sqlite:////data/pellets.db \
    INGRESS_ONLY=true

EXPOSE 8099
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8099"]
```

Points to know:

- `/data` is the folder HA keeps between restarts, updates and backups. The SQLite file goes there. **Anything written elsewhere in the container is lost on update.**
- Port **8099** is the default ingress port in `config.yaml`.
- Since Supervisor 2026.04, `BUILD_FROM` is no longer passed to the Dockerfile automatically, so the base image is written explicitly in the `FROM` lines. The `LABEL io.hass.*` lines are described in the HA docs for images not produced by the HA builder.
- `INGRESS_ONLY=true` activates the middleware of milestone 1: only `172.30.32.2` is served. Your PC is not that address, so **a container run on your PC returns 403 unless you override it** (below).

**`.dockerignore`**

```text
**/node_modules
**/dist
**/.venv
**/__pycache__
**/*.db
**/test-results
**/playwright-report
.git
```

### 5.2 `config.yaml`, key by key

Already created in milestone 0, unchanged:

**`config.yaml`**

```yaml
name: Pellet tracker
version: "0.1.0"
slug: pellet_tracker
description: Track the pellet bag inventory over time
arch:
  - aarch64
  - amd64
startup: application
boot: auto
ingress: true
ingress_port: 8099
panel_icon: mdi:fire
panel_title: Pellets
```

See Appendix B for each key. `ingress: true` and `ingress_port: 8099` are the two that matter. `homeassistant_api` is absent on purpose, it is added in milestone 6.

### 5.3 Test the image on your PC ⚠

```powershell
docker build -t local/pellet-tracker .
docker run --rm -p 8099:8099 -e INGRESS_ONLY=false -v ${PWD}/.data:/data local/pellet-tracker
```

Open `http://localhost:8099`. Stop, start again: the records persist in `.data/pellets.db`. Add `.data/` to `.gitignore`.

### 5.4 The fake ingress

You can reproduce the HA sub-path without HA. This script is a small proxy that does what ingress does: it listens on a URL with a random-looking prefix, **strips the prefix**, forwards to your server and adds `X-Ingress-Path`.

**`tools/fake-ingress.mjs`**

```js
// Tiny stand-in for Home Assistant ingress, to test the "unknown sub-path" problem
// without Home Assistant. Usage: node tools/fake-ingress.mjs
// Then open http://localhost:8123/api/hassio_ingress/fake-token/
import http from "node:http";

const PREFIX = "/api/hassio_ingress/fake-token";
const TARGET = { hostname: "127.0.0.1", port: 8000 };

http
  .createServer((req, res) => {
    if (req.url === PREFIX) {
      res.writeHead(307, { Location: `${PREFIX}/` });
      return res.end();
    }
    if (!req.url.startsWith(`${PREFIX}/`)) {
      res.writeHead(404);
      return res.end(`Not found. Open ${PREFIX}/`);
    }
    // Like the real ingress: strip the prefix, add X-Ingress-Path.
    const upstream = http.request(
      { ...TARGET, path: req.url.slice(PREFIX.length), method: req.method, headers: { ...req.headers, "x-ingress-path": PREFIX } },
      (up) => {
        res.writeHead(up.statusCode ?? 502, up.headers);
        up.pipe(res);
      },
    );
    upstream.on("error", () => {
      res.writeHead(502);
      res.end("Backend not reachable on :8000");
    });
    req.pipe(upstream);
  })
  .listen(8123, () => console.log(`Fake ingress on http://localhost:8123${PREFIX}/`));
```

```powershell
# terminal 1: the backend serving the built frontend
cd frontend; npm run build; cd ..
Remove-Item -Recurse -Force backend\static -ErrorAction SilentlyContinue
Copy-Item -Recurse frontend\dist backend\static
cd backend; uvicorn app.main:app --port 8000
# terminal 2
node tools\fake-ingress.mjs
```

Open `http://localhost:8123/api/hassio_ingress/fake-token/`. The app must work exactly as on `:8000`.

**Why this matters.** Replace `"api/records"` by `"/api/records"` in `src/api.ts`, rebuild and reload: the page loads but the data does not. The browser asks `http://localhost:8123/api/records`, which does not exist. Put it back. This is the exact bug you would otherwise meet for the first time inside HA.

> Note: FastAPI's `/docs` page does not work through ingress. It loads `/openapi.json` with an absolute path. Use `/docs` on `localhost:8000` during development only.

### 5.5 An end-to-end test

Component tests mock the API. One end-to-end test uses the **real** backend and the **built** frontend. It uses the normal `@playwright/test` runner (📚 `Playwright.md › Setup`, L3).

**`frontend/playwright.config.ts`**

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
```

**`frontend/e2e/full-stack.spec.ts`**

```ts
import { expect, test } from "@playwright/test";

// Run against the real backend serving the built frontend.
// APP_URL=http://localhost:8123/api/hassio_ingress/fake-token/ simulates ingress.
const APP_URL = process.env.APP_URL ?? "http://localhost:8000/";

test("add a record, see it in the table, delete it", async ({ page }) => {
  await page.goto(APP_URL);
  await expect(page.getByRole("heading", { name: "Pellet stock" })).toBeVisible();

  await page.getByLabel("Date").fill("2026-05-01");
  await page.getByLabel("Bags").fill("33");
  await page.getByRole("button", { name: "Add record" }).click();

  const row = page.getByRole("row", { name: /33/ });
  await expect(row).toBeVisible();
  await expect(page.getByRole("img", { name: "Pellet stock over time" })).toBeVisible();

  await page.getByRole("button", { name: "Delete record of 2026-05-01" }).click();
  await expect(row).toHaveCount(0);
});
```

Add `"e2e": "playwright test"` to the scripts of `package.json`.

```powershell
cd frontend
npm run e2e                                                                      # direct
$env:APP_URL="http://localhost:8123/api/hassio_ingress/fake-token/"; npm run e2e  # through the fake ingress
```

### Checkpoint 3

- [ ] The Docker image builds and runs; the data survives a restart of the container.
- [ ] A container started **without** `-e INGRESS_ONLY=false` answers 403 from your PC (this is the security rule working).
- [ ] The app works at `http://localhost:8123/api/hassio_ingress/fake-token/`.
- [ ] The e2e test passes directly and through the fake ingress, and fails if you put the leading `/` back.
- [ ] Commit.

---

## 6. Milestone 4: run it in a local HA dev instance

**Goal.** Run the real thing (Supervisor, ingress, the HA login) on your PC, so that mistakes cost nothing before you touch your real device.

📚 Your notes: none. This is new.

### 6.1 Set up the devcontainer ⚠

This follows the official page "Local app testing" of the HA developer docs (Appendix E):

1. In VS Code install the **Dev Containers** extension.
2. From the repository `home-assistant/devcontainer` on GitHub, copy `apps/devcontainer.json` to `.devcontainer/devcontainer.json` in your project, and `apps/tasks.json` to `.vscode/tasks.json`.
3. Open the project root folder in VS Code, then run **Dev Containers: Rebuild and Reopen in Container** (Command Palette). The first run is slow.
4. Run the task **Start Home Assistant** (*Terminal → Run Task*). It bootstraps a Supervisor and a Home Assistant.
5. Open `http://localhost:7123/` and complete the HA onboarding (create a test user).

Apps found in the **root folder of the repository** show up automatically in the **Local Apps** repository of that dev instance. Your project root has a `config.yaml`, so it is found.

### 6.2 Install the skeleton (milestone 0) or the app ⚠

In the dev HA: *Settings → Apps* (formerly *Add-ons*) → the app store → find **Local Apps** → *Pellet tracker* → *Install*. The official page does not spell out the exact clicks, and menu labels move between releases. If the app does not appear, reload the store (the three-dots menu of the store has a *Check for updates* entry) and check the Supervisor log.

Then on the app page: *Start*, switch on **Show in sidebar**, open it from the sidebar. After your changes, use *Rebuild* on the app page to rebuild from your folder.

The **Log** tab of the app shows its `stdout` and `stderr`. This is where a Python traceback appears. Learn this tab early.

### 6.3 Testing inside HA

Go through the checklist of milestone 1 again, but in the HA panel this time, and add:

- [ ] The panel opens from the sidebar and shows the chart.
- [ ] Adding and deleting records works, and survives an app restart (Stop, Start).
- [ ] The app **Log** has no traceback.
- [ ] The container is only reachable through the panel. If you can reach the app's port directly from your PC and get data, `INGRESS_ONLY` is off or a `ports:` entry exposes it, and you have a hole. A 403 there means the rule works.
- [ ] Reload the browser on the panel (F5): the page reloads without a blank screen.

### 6.4 Debugging tips

| Symptom | Likely cause |
|---|---|
| Blank panel, assets 404 in the browser network tab | Absolute URLs: Vite `base` or a `/` in a `fetch` |
| The panel shows `{"detail":"Forbidden"}` | `INGRESS_ONLY` is on but the caller is not `172.30.32.2` (running outside HA?) |
| App does not start, log shows `ModuleNotFoundError` | A dependency missing from `requirements.txt` |
| Changes not visible | You did not rebuild, or the browser cached the old assets (hard reload) |
| Data lost after rebuild | The database is not in `/data` |

### Checkpoint 4

- [ ] The full checklist above passes in the dev HA.
- [ ] You can describe, without looking, the path of a request from your browser to the database (the diagram of section 0.1).

> I cannot test the phone app against a dev instance running on your PC, so the phone check is done in milestone 5.

---

## 7. Milestone 5: move to production on your Nabu Casa device

**Goal.** Run the same app on your real HA, reachable from the phone app and the web, with your real data.

Nabu Casa is the remote-access service and the device maker. Your app runs **on the HA device**; the Nabu Casa cloud only forwards your browser to the device, so ingress works remotely in the same way.

### 7.1 Before you start

- [ ] A **full HA backup** exists (*Settings → System → Backups*). If something goes wrong, you restore this.
- [ ] The app folder is clean: no `node_modules`, `.venv`, `dist`, `*.db` (the `.dockerignore` handles the image, but you copy the folder yourself).
- [ ] `version` in `config.yaml` is what you want (`0.1.0`).

### 7.2 Copy the app to the device ⚠

According to the HA docs for testing on a real device:

1. Install the **Samba share** app (or **Advanced SSH & Web Terminal**) from the official apps.
2. Copy your project folder as a **subfolder of the `local_apps` location** (the `config.yaml` must be at `local_apps/pellet_tracker/config.yaml`). Older articles call this location `/addons`; the current docs say `/local_apps`.
3. If your `config.yaml` has an `image:` key, comment it out so that the app builds on the device. This tutorial's file has none.

Copy these only: `config.yaml`, `Dockerfile`, `.dockerignore`, `backend/` (without `.venv`, `pellets.db`, `__pycache__`), `frontend/` (without `node_modules`, `dist`, `test-results`).

### 7.3 Install and start ⚠

*Settings → Apps → app store → Local Apps → Pellet tracker → Install*. The first build compiles the frontend on the device: on a small ARM device expect several minutes, and the device needs internet access during this build (npm and pip packages).

If you prefer not to build Node on the device, build `frontend/dist` on your PC and replace the Node stage of the Dockerfile with `COPY frontend/dist ./static`.

Then *Start*, switch on **Show in sidebar** and **Start on boot**, and open the **Log**.

### 7.4 Import your data

Use the **Import CSV** button from the exercise in section 4.6, or add the records by hand. Check the chart.

### 7.5 Test on the phone

- [ ] Open the HA companion app: the *Pellets* entry is in the sidebar. Open it.
- [ ] Add a record on the phone; see it on the web UI.
- [ ] Switch the phone off Wi-Fi (mobile data): it still works (through Nabu Casa).
- [ ] *Settings → System → Backups* → create a backup; the app data (`/data`) is part of it (the default `backup: hot` keeps the app running during backup).

By default the sidebar entry is shown only to **admin** users (`panel_admin` is true by default). Set `panel_admin: false` in `config.yaml` if other household members must see it.

### 7.6 Update and rollback

- **Update:** change the code, bump `version` in `config.yaml` (for example `0.1.1`), copy the files again, and use the *Update* (or *Rebuild*) button of the app. The database in `/data` is kept.
- **Rollback:** restore the backup of 7.1, or copy the previous version of the folder back, bump to a higher `version`, and update.

### Checkpoint 5

- [ ] Web and phone both show the app and the real data.
- [ ] You added a record from the phone and saw it from the web.
- [ ] A backup that includes the app was created.
- [ ] Tag the commit: `git tag v0.1.0`.

---

## 8. Milestone 6 (optional): publish `sensor.pellet_bags` to HA

**Goal.** Make the current stock a real HA value, so you can use it on a dashboard and in automations (notify me when stock is low).

📚 Your notes: `Typescript/Typescript.md › throw-try-catch` (L320) for the error-handling idea (the Python version is `try/except`).

**Missing knowledge: how the app talks to HA.** With `homeassistant_api: true` in `config.yaml`, Supervisor lets your app call the HA API at `http://supervisor/core/api/` and injects an access token in the environment variable `SUPERVISOR_TOKEN`. You send it as `Authorization: Bearer <token>`. You create nothing in the HA profile. To set a state: `POST http://supervisor/core/api/states/sensor.pellet_bags` with `{"state": 42, "attributes": {...}}`.

### 8.1 Code

Add to `config.yaml`:

```yaml
homeassistant_api: true
```

Create `backend/app/ha_sync.py`. It does nothing when there is no token, so your PC, your tests and Postgres are unaffected:

**`backend/app/ha_sync.py`**

```python
"""Publish the current stock to Home Assistant as sensor.pellet_bags.

Only active inside the app: Home Assistant injects SUPERVISOR_TOKEN there
(requires `homeassistant_api: true` in config.yaml). Everywhere else it does nothing.
"""
import datetime as dt
import logging
import os

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import SessionLocal
from .models import Record

log = logging.getLogger("ha_sync")

SUPERVISOR_TOKEN = os.getenv("SUPERVISOR_TOKEN")
STATE_URL = "http://supervisor/core/api/states/sensor.pellet_bags"


def current_stock(db: Session, today: dt.date | None = None) -> float | None:
    """Value of the latest record dated today or before (future records are ignored)."""
    today = today or dt.date.today()
    stmt = (
        select(Record.bags)
        .where(Record.date <= today)
        .order_by(Record.date.desc(), Record.id.desc())
        .limit(1)
    )
    return db.scalars(stmt).first()


def publish_stock(db: Session) -> None:
    if not SUPERVISOR_TOKEN:
        return
    bags = current_stock(db)
    if bags is None:
        return
    payload = {
        "state": bags,
        "attributes": {
            "friendly_name": "Pellet bags",
            "unit_of_measurement": "bags",
            "state_class": "measurement",
            "icon": "mdi:fire",
        },
    }
    try:
        httpx.post(
            STATE_URL,
            headers={"Authorization": f"Bearer {SUPERVISOR_TOKEN}"},
            json=payload,
            timeout=5,
        ).raise_for_status()
    except httpx.HTTPError as exc:
        # Never break the API because Home Assistant is unreachable.
        log.warning("Could not publish sensor.pellet_bags: %s", exc)


def publish_stock_task() -> None:
    """Entry point for FastAPI background tasks (they need their own DB session)."""
    with SessionLocal() as db:
        publish_stock(db)
```

Design choices:

- "Current stock" is the latest record **dated today or earlier**. A record dated next week does not change the sensor today.
- A failure to reach HA only logs a warning. A broken HA must never make "add record" fail.
- The publishing runs as a **background task**, after the HTTP response is sent. It opens its own database session (`SessionLocal`), because the request's session is already closed.

Wire it in `routes.py`: each function that writes gets a `background: BackgroundTasks` parameter and a call `background.add_task(publish_stock_task)` just before `return`:

```python
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response
from .ha_sync import publish_stock_task

@router.post("", response_model=RecordOut, status_code=201)
def create_record(payload: RecordIn, db: DbSession, background: BackgroundTasks):
    record = Record(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    background.add_task(publish_stock_task)   # <- new
    return record
```

Do the same in `create_records_bulk`, `update_record` and `delete_record`. In `main.py` call it once at startup, so the sensor exists after every app start:

```python
from .ha_sync import publish_stock_task

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    publish_stock_task()      # <- new: does nothing outside the app
    yield
```

### 8.2 Tests

HTTP is replaced by a fake with `monkeypatch`, so no HA is needed:

**`backend/tests/test_ha_sync.py`**

```python
import datetime as dt

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import ha_sync
from app.db import Base
from app.models import Record


@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with sessionmaker(bind=engine)() as session:
        yield session


def test_current_stock_is_the_latest_record_up_to_today(db):
    db.add_all(
        [
            Record(date=dt.date(2026, 1, 1), bags=40),
            Record(date=dt.date(2026, 2, 1), bags=25),
            Record(date=dt.date(2026, 6, 1), bags=99),  # in the future: ignored
        ]
    )
    db.commit()
    assert ha_sync.current_stock(db, today=dt.date(2026, 3, 1)) == 25


def test_current_stock_is_none_without_records(db):
    assert ha_sync.current_stock(db) is None


def test_publish_does_nothing_without_a_token(db, monkeypatch):
    monkeypatch.setattr(ha_sync, "SUPERVISOR_TOKEN", None)
    called = []
    monkeypatch.setattr(httpx, "post", lambda *a, **k: called.append(1))
    ha_sync.publish_stock(db)
    assert called == []


def test_publish_posts_the_state(db, monkeypatch):
    monkeypatch.setattr(ha_sync, "SUPERVISOR_TOKEN", "secret")
    db.add(Record(date=dt.date(2026, 1, 1), bags=12))
    db.commit()
    sent = {}

    class FakeResponse:
        def raise_for_status(self):
            pass

    def fake_post(url, headers, json, timeout):
        sent.update(url=url, headers=headers, json=json)
        return FakeResponse()

    monkeypatch.setattr(httpx, "post", fake_post)
    ha_sync.publish_stock(db)

    assert sent["url"].endswith("/api/states/sensor.pellet_bags")
    assert sent["headers"]["Authorization"] == "Bearer secret"
    assert sent["json"]["state"] == 12
```

`pytest` must now pass 17 tests.

### 8.3 Use the sensor ⚠

After a restart of the app, *Developer tools → States* should list `sensor.pellet_bags`.

A low-stock notification (replace the notify service with the one of your phone; it is named `notify.mobile_app_<your_phone>`):

```yaml
alias: Pellets low stock
triggers:
  - trigger: numeric_state
    entity_id: sensor.pellet_bags
    below: 5
actions:
  - action: notify.mobile_app_your_phone
    data:
      title: Pellets
      message: "Only {{ states('sensor.pellet_bags') }} bags left"
```

For a dashboard use a *Sensor* or *Gauge* card, or a history graph card.

### 8.4 Limits to know

A state written through the REST API is not a registered entity: it has no unique id, cannot be renamed in the UI, and typically disappears after an HA restart until the app publishes again. Two remedies, which make good exercises:

- Republish every hour from a background loop in the app.
- Switch to **MQTT discovery**: your app publishes a discovery message to an MQTT broker (for example the Mosquitto app) and HA creates a proper, persistent entity. It needs a broker, but only `ha_sync.py` changes.

### Checkpoint 6

- [ ] `pytest` passes, including the new tests.
- [ ] The sensor shows the latest stock in *Developer tools → States* after adding a record.
- [ ] The low-stock automation fires when you lower the stock under the threshold.

---

## 9. Milestone 7 (optional): swap SQLite for Postgres

**Goal.** Run the same code on PostgreSQL, move your data, and understand what actually changes.

📚 Your notes, which are the heart of this milestone: `DataBase/PostgreSQL.md › Creating and deleting a database` (L1), `› Data types` (L352), `› Constraints` (L977) with `› CHECK constraint` (L1261), `› Sequences` (L1331) and `› Linking sequence with tables` (L1464), `› Date and time functions` (L1776).

### 9.1 Do you need it?

SQLite is a good fit for one app with a few writers. Postgres is worth it when several services share the data, when you want your Postgres tooling, or when you want to learn. The code change is small by design: the connection URL is an environment variable.

### 9.2 A local Postgres

`docker-compose.yml` at the project root:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: pellet
      POSTGRES_PASSWORD: pellet
      POSTGRES_DB: pellet
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
```

```powershell
docker compose up -d
pip install "psycopg[binary]"      # the Postgres driver; add it to requirements.txt too
```

(The code was verified on PostgreSQL 16; 17 works the same way for this schema.)

### 9.3 Point the app at it

No code change in `app/`:

```powershell
$env:DATABASE_URL="postgresql+psycopg://pellet:pellet@localhost:5432/pellet"
uvicorn app.main:app --reload
```

`db.py` already drops the SQLite-only `check_same_thread` option when the URL is not SQLite. Look at what SQLAlchemy created:

```sql
\d records
 id   integer           not null  default nextval('records_id_seq'::regclass)
 date date              not null
 bags double precision  not null
 Indexes: records_pkey PRIMARY KEY (id), ix_records_date btree (date)
```

This is your own notes in action: an auto-incrementing key is a **sequence** plus a default (L1331), `date` is a real `DATE` type (L352).

**Exercises with your notes.** (1) Change `bags` to `Numeric(6, 2)`: exact decimals, no float rounding. (2) Add a database-level `CHECK (bags >= 0)` constraint (L1261): Pydantic already refuses negative values, but a constraint protects the data from every other writer, including you in `psql`.

### 9.4 Run the same tests on Postgres

Replace `tests/conftest.py` with a version that picks the database from `TEST_DATABASE_URL`, and that recreates the schema for each test:

**`backend/tests/conftest.py`**

```python
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app

# By default the tests use a throw-away in-memory SQLite database.
# TEST_DATABASE_URL=postgresql+psycopg://... runs the SAME tests on Postgres.
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", "sqlite://")


def make_test_engine():
    if TEST_DATABASE_URL.startswith("sqlite"):
        return create_engine(
            TEST_DATABASE_URL,
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,  # one shared connection, otherwise each connection sees its own empty memory DB
        )
    return create_engine(TEST_DATABASE_URL)


@pytest.fixture
def client():
    engine = make_test_engine()
    Base.metadata.drop_all(engine)  # start from a clean schema (matters for Postgres)
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False)

    def override_get_db():
        with TestingSession() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)  # no "with": we do not want the real startup to run
    app.dependency_overrides.clear()
    engine.dispose()
```

```powershell
pytest                                                                             # SQLite, in memory
$env:TEST_DATABASE_URL="postgresql+psycopg://pellet:pellet@localhost:5432/pellet"; pytest   # Postgres
```

**Use a throw-away database for this**: the fixture drops and recreates the tables.

### 9.5 Migrate your data

The script copies all rows and **keeps the ids**. Read the comment about the sequence: it is the point of the exercise.

**`backend/scripts/sqlite_to_postgres.py`**

```python
"""Copy all records from a SQLite file to another database (e.g. Postgres).

Usage:
  python -m scripts.sqlite_to_postgres sqlite:///./pellets.db postgresql+psycopg://user:pw@host/db
"""
import sys

from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session

from app.db import Base
from app.models import Record

source_url, target_url = sys.argv[1], sys.argv[2]
source = create_engine(source_url)
target = create_engine(target_url)

Base.metadata.create_all(target)

with Session(source) as src, Session(target) as dst:
    rows = src.scalars(select(Record).order_by(Record.id)).all()
    # Keep the same ids so nothing that refers to them breaks.
    dst.add_all(Record(id=r.id, date=r.date, bags=r.bags) for r in rows)
    dst.flush()

    if target.dialect.name == "postgresql":
        # We inserted explicit ids, so the identity sequence is still at 1.
        # Move it after the highest id, or the next POST fails with a duplicate key.
        dst.execute(
            text(
                "SELECT setval(pg_get_serial_sequence('records', 'id'), "
                "COALESCE((SELECT MAX(id) FROM records), 1), (SELECT COUNT(*) FROM records) > 0)"
            )
        )
    dst.commit()
    print(f"Copied {len(rows)} records")
```

```powershell
cd backend
python -m scripts.sqlite_to_postgres sqlite:///./pellets.db postgresql+psycopg://pellet:pellet@localhost:5432/pellet
```

**The pitfall.** Inserting rows with explicit ids does **not** advance the sequence behind the `id` column. The sequence is still at 1, so the first `POST` after migration tries to use `id = 1` and fails with *duplicate key* (the API returns a 500). This was reproduced while writing the tutorial. The `setval(...)` call fixes it. Check it: after migration, create a record through the API; its id must be higher than all the imported ones. That is `PostgreSQL.md › Setting a sequence current value` (L1424) applied to a real problem.

### 9.6 Postgres in production ⚠

The app container only needs `DATABASE_URL`. Options: Postgres on another machine (NAS, server) reachable from the HA device, or a community Postgres app from the app store (check that it is maintained). Apps reach each other by an internal host name, shown on the page of the target app. Put the URL in the app configuration rather than in the image, using the `options` and `schema` keys of `config.yaml` and reading `/data/options.json` (Appendix B). Remember to make backups of the Postgres data too: the HA backup of your app no longer contains it.

### 9.7 Schema changes: Alembic ⚠

`create_all` only creates **missing tables**; it never alters an existing one. As soon as you add a column, you need migrations. The Python tool is **Alembic**: `pip install alembic`, `alembic init migrations`, set `target_metadata = Base.metadata` in `migrations/env.py`, then `alembic revision --autogenerate -m "add note"` and `alembic upgrade head`. Run `upgrade head` at app startup instead of `create_all`. Not exercised in this tutorial; follow the Alembic docs when you need it.

### Checkpoint 7

- [ ] The same 17 tests pass on SQLite and on Postgres.
- [ ] Your data is in Postgres, ids preserved.
- [ ] The first record created after migration gets a new id (no duplicate key).
- [ ] You can explain, from your notes, why the sequence needed `setval`.

---

## 10. Milestone 8: quality and maintenance

### 10.1 One command for all tests

Add a root `package.json` script or a `Makefile`/PowerShell script. A PowerShell version, `tools/test-all.ps1`:

```powershell
$ErrorActionPreference = "Stop"
Push-Location backend;  .venv\Scripts\python -m pytest;                Pop-Location
Push-Location frontend; npm run typecheck; npm run ct; npm run build;  Pop-Location
Write-Host "All good"
```

### 10.2 Continuous integration ⚠

A GitHub Actions file, `.github/workflows/ci.yml`. If your team uses Azure Pipelines, the steps are the same; translate the syntax.

```yaml
name: ci
on: [push, pull_request]
jobs:
  backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.13" }
      - run: pip install -r backend/requirements-dev.txt
      - run: pytest
        working-directory: backend
  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "22" }
      - run: npm ci
        working-directory: frontend
      - run: npx playwright install --with-deps chromium
        working-directory: frontend
      - run: npm run typecheck && npm run ct && npm run build
        working-directory: frontend
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t pellet-tracker .
```

### 10.3 Backup and restore, tested

A backup you never restored is a hope, not a backup. In the **dev HA**: create a backup, delete some records, restore the backup, check that the records are back. Also export your records occasionally (add a `GET /api/records/export.csv` endpoint, a small exercise).

### 10.4 Versions and changelog

Keep `CHANGELOG.md` in the app folder (HA shows it on the app page), and bump `version` for every change you deploy. Use `git tag v0.x.y` per release.

### Checkpoint 8

- [ ] `tools/test-all.ps1` is green.
- [ ] CI is green on a pull request.
- [ ] You restored a backup in the dev HA and saw your data come back.

---

## 11. Milestone 9: where to grow

The architecture (an API owning its data, a React UI, optional HA hooks) accommodates all of these without restructuring. For each: what to add, and which of your notes to reread.

| Idea | Design sketch | Your notes |
|---|---|---|
| **Consumption per day** | Derive from consecutive records: a decrease between two records is consumption, an increase is a refill. Do it in SQL with window functions (`LAG`) or in Python. Expose `GET /api/stats`. Show as a second chart | `PostgreSQL.md › Aggregation` (L1676), `› Date and time functions` (L1776) |
| **Days left forecast** | Average daily consumption of the last N days, then `current / rate`. Publish a second sensor `sensor.pellet_days_left` | |
| **Edit a record** | A `useUpdateRecord` mutation plus an edit row in the table. Optimistic updates for a snappy feel | `React.md › Optimistic Updating` (L2162) |
| **Several inventories** (pellets, firewood, oil) | An `items` table and a foreign key `item_id` on `records`; a selector in the UI | `PostgreSQL.md › FOREIGN KEY constraint` (L1189) |
| **Per-user features** | Ingress sends the HA user in headers (such as `X-Remote-User-Id`; check the current docs). Store who added a record | |
| **Notifications** | Move the low-stock logic from an HA automation to the app, or keep the automation: the sensor is the contract | |
| **Weather correlation** | Join daily consumption with outdoor temperature read from an HA entity through the Supervisor API | |
| **A proper HA integration** | A custom integration (Python) in HACS gives a config flow and registered entities; the same API and UI can be reused | |
| **Error boundaries and offline** | An error boundary around the chart; retry and cache policy | `React.md › Error Boundaries` (L1551) |

---

## Appendix A. Troubleshooting

| Problem | Cause and fix |
|---|---|
| `npm run ct`: *Playwright Test did not expect test() to be called here* | Two Playwright versions. Install `@playwright/experimental-ct-react` and `@playwright/test` at the same exact version (4.1) |
| Chart test finds no `.recharts-line-curve` | The `ResponsiveContainer` parent has no width. Wrap in a `div` with a fixed width in the test |
| Page loads but data does not, behind ingress | A `fetch("/api/...")` with a leading slash, or Vite `base` is not `"./"` |
| 403 `Forbidden` from the container | `INGRESS_ONLY=true` and the caller is not `172.30.32.2`. Expected outside HA; use `-e INGRESS_ONLY=false` locally |
| `/docs` blank or 404 behind ingress | Expected; use `/docs` on `localhost:8000` only |
| `sqlite3.ProgrammingError: SQLite objects created in a thread...` | `check_same_thread: False` is missing in `db.py` |
| Duplicate key on the first POST after migrating to Postgres | The sequence was not moved. Run the `setval` of section 9.5 |
| PowerShell: `curl` prints a security prompt or odd output | In PowerShell, `curl` is an alias. Use `curl.exe` |
| `.venv\Scripts\Activate.ps1` blocked | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| A date shows one day off in the chart | Parsed as UTC but formatted in local time. Format with `timeZone: "UTC"` (4.4) |
| App starts then stops immediately | Read the app **Log** in HA. Usually a missing dependency or a wrong `CMD` |
| Data lost on update | The database file is not under `/data` |

## Appendix B. `config.yaml` keys used

Taken from the HA app configuration docs:

| Key | Value here | Meaning |
|---|---|---|
| `name`, `description` | text | Shown in the HA UI |
| `version` | `"0.1.0"` | Bump it to get an update. Quote it so YAML keeps it a string |
| `slug` | `pellet_tracker` | Unique id. Must match the folder name you use |
| `arch` | `aarch64`, `amd64` | CPU types supported. A Nabu Casa Green/Yellow is `aarch64` |
| `startup` | `application` | Start order group. `application` starts last |
| `boot` | `auto` | Start with HA |
| `ingress` | `true` | Enables the panel through ingress |
| `ingress_port` | `8099` | The port your server listens on. 8099 is the default |
| `panel_icon`, `panel_title` | `mdi:fire`, `Pellets` | Sidebar entry. Icons are from the Material Design Icons set |
| `panel_admin` | default `true` | Only admins see the entry. Set `false` for everybody |
| `homeassistant_api` | `true` (milestone 6) | Lets the app call HA at `http://supervisor/core/api/` with `SUPERVISOR_TOKEN` |
| `backup` | default `hot` | Backed up while running. `cold` stops the app first |
| `init` | default `true` | Leave as is with a plain Python image. Set `false` only with images that have their own init (s6) |
| `options`, `schema` | not used | A configuration form for the user; the values arrive in `/data/options.json` |

## Appendix C. Cheat sheet

| Task | Command |
|---|---|
| Activate the venv | `.venv\Scripts\Activate.ps1` |
| Run the API (reload on save) | `uvicorn app.main:app --reload` |
| Run backend tests | `pytest`, `pytest -x`, `pytest -k name` |
| Tests on Postgres | `$env:TEST_DATABASE_URL="postgresql+psycopg://..."; pytest` |
| Run the UI in dev | `npm run dev` (needs the API on :8000) |
| Component tests | `npm run ct`, `npm run ct -- tests-ct/File.spec.tsx`, `-- --headed -g "name"` |
| Type-check, build | `npm run typecheck`, `npm run build` |
| End-to-end test | `npm run e2e` (the API serves the built UI on :8000) |
| Fake ingress | `node tools\fake-ingress.mjs`, open `http://localhost:8123/api/hassio_ingress/fake-token/` |
| Build and run the image | `docker build -t local/pellet-tracker .` then `docker run --rm -p 8099:8099 -e INGRESS_ONLY=false -v ${PWD}/.data:/data local/pellet-tracker` |
| Start dev HA | VS Code task **Start Home Assistant**, then `http://localhost:7123` |

## Appendix D. Map of your notes used by this tutorial

| Chapter | Notes file › section (line) |
|---|---|
| 1.2 Python primer | `Typescript.md` › Getting Started (L4), Classes (L381), Decorators (L1236), Modules (L1498), throw-try-catch (L320) |
| 1.3 FastAPI | `Typescript.md` › NodeJs and Typescript (L1888), Adding endpoints (L1957), Testing the Server (L2037) |
| 1.4, 3, 9 database | `PostgreSQL.md` › Data types (L352), Constraints (L977), PRIMARY KEY (L1109), FOREIGN KEY (L1189), CHECK (L1261), Sequences (L1331), Aggregation (L1676), Date and time functions (L1776) |
| 1.5 pytest | `Playwright.md` › Fixtures (L96), Structure of a Spec File (L159), Before and After Hooks (L189) |
| 4 TypeScript and React | `Typescript.md` › Vite (L1569), React and Typescript (L1677), utility types (L1231), Generic Types (L908); `React.md` › controlled component (L468), useEffect (L1164), Sending Http request (L1588), Custom Hooks (L1806), Tanstack Query (L1919) |
| 4.7, 5.5 Playwright | `Playwright.md` › Setup (L3), Component testing commands (L31), Locators (L440), getByRole (L442), Assertions (L686), Typing and Keyboard (L735) |
| Labs | `_lab/playwright-ct.config.ts`, `_lab/tests-ct/README.md`, `_lab/src/concepts/query-default-retry.ts`, `_lab/src/concepts/lost-update-whole-document-put.ts` |

**Not in your notes yet** (candidates for new chapters, after you do this tutorial): Python basics, FastAPI, Pydantic, SQLAlchemy, pytest, Docker, Recharts, Home Assistant apps. Your `_index/gaps.md` is the place to log them.

## Appendix E. Sources (HA docs read while writing)

- HA developer docs, app configuration: https://developers.home-assistant.io/docs/apps/configuration
- HA developer docs, local app testing: https://developers.home-assistant.io/docs/apps/testing
- HA developer docs, app presentation and ingress: https://developers.home-assistant.io/docs/apps/presentation
- HA contributors docs, app communication (Core API, Supervisor token): https://contributors.home-assistant.io/apps/guides/communication/
- Devcontainer files: the `apps/` folder of https://github.com/home-assistant/devcontainer
