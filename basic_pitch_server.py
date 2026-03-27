"""
Basic Pitch conversion server.
Run alongside `npm run dev` for MIDI conversion.

Install deps:
  pip install fastapi uvicorn basic-pitch python-multipart

Run:
  python basic_pitch_server.py
"""

import os
import shutil
import tempfile

import uvicorn
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from basic_pitch.inference import predict
from basic_pitch import ICASSP_2022_MODEL_PATH

app = FastAPI(title="Basic Pitch Server")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["*"],
)

print("Basic Pitch server ready.", flush=True)


@app.post("/convert")
async def convert(file: UploadFile):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")

    tmp_dir = tempfile.mkdtemp()
    in_path = os.path.join(tmp_dir, "input.wav")
    out_path = os.path.join(tmp_dir, "output.mid")

    try:
        with open(in_path, "wb") as f:
            f.write(content)

        _, midi_data, _ = predict(in_path, ICASSP_2022_MODEL_PATH)
        midi_data.write(out_path)

        with open(out_path, "rb") as f:
            midi_bytes = f.read()

        return Response(
            content=midi_bytes,
            media_type="audio/midi",
            headers={"Content-Disposition": "attachment; filename=output.mid"},
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")
