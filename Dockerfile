FROM python:3.12-slim

WORKDIR /app
ENV PYTHONPATH=/app/src \
    PYTHONUNBUFFERED=1 \
    GTD_HOST=0.0.0.0 \
    GTD_PORT=8765 \
    GTD_DATA_DIR=/data

RUN pip install --no-cache-dir \
    "fastapi>=0.115,<1" \
    "uvicorn[standard]>=0.30,<1" \
    "pydantic>=2.7,<3"

COPY app/src ./src
COPY app/web ./web
COPY app/assets ./assets

RUN mkdir -p /data
VOLUME ["/data"]
EXPOSE 8765
CMD ["python", "-m", "gtd_app.main"]
