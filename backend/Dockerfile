# MenuMind API container (optional: Render's native Python runtime via render.yaml needs no Docker).
# Lightweight: embeddings run on ONNX Runtime, no PyTorch. ~250 MB RAM at runtime.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    EMBEDDING_CACHE_DIR=.models \
    PORT=8000

WORKDIR /app
RUN useradd --create-home --uid 1000 user

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY --chown=user . .

# Download the embedding model at build time so startup doesn't need it.
RUN python -c "from rag import create_embeddings; create_embeddings(['warm up'])" \
 && mkdir -p chroma_store data \
 && chown -R user /app

USER user
EXPOSE 8000
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
