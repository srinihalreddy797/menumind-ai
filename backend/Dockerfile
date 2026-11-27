# MenuMind API — container for Hugging Face Spaces (Docker SDK) or any container host.
# Free-tier friendly: CPU-only PyTorch, embedding model baked into the image.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/.cache/huggingface

WORKDIR /app

# Hugging Face Spaces runs containers as UID 1000.
RUN useradd --create-home --uid 1000 user

# CPU build of PyTorch first; otherwise sentence-transformers pulls the multi-GB CUDA build.
COPY requirements.txt .
RUN pip install --index-url https://download.pytorch.org/whl/cpu torch \
 && pip install -r requirements.txt

COPY --chown=user . .

# Download the MiniLM embedding model at build time so startup needs no network for it.
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')" \
 && mkdir -p chroma_store data \
 && chown -R user /app

USER user
ENV HF_HUB_OFFLINE=1 \
    TRANSFORMERS_OFFLINE=1 \
    PORT=7860

EXPOSE 7860
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
