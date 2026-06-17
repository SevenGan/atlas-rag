FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY pyproject.toml ./
COPY app ./app
RUN pip install --upgrade pip && pip install .

FROM base AS test
COPY tests ./tests
RUN pip install ".[dev]" && pytest -q && ruff check app tests

FROM base AS runtime
RUN useradd --create-home --uid 10001 appuser \
    && mkdir -p /app/data/uploads /app/data/demo \
    && chown -R appuser:appuser /app
USER appuser
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
