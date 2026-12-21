FROM python:3.12.16 AS builder

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1
WORKDIR /app


RUN python -m venv .venv
COPY requirements.txt ./
RUN .venv/bin/pip install -r requirements.txt
FROM python:3.12.16-slim
WORKDIR /app
COPY --from=builder /app/.venv .venv/
COPY . .
# The app lives in src/ and its modules import each other by name
# (from Service import ...), so put src/ on the import path and run main.py's `app`.
CMD ["/app/.venv/bin/uvicorn", "main:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]
