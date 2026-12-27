"""Candidate detector only. Compare full horizons allowing a cyclic shift in longitude."""

from __future__ import annotations

import cv2
import numpy as np

from review import REPORT, lines
from source import CACHE, local, read, save

BINS = 128
THRESHOLD = 0.64


def signature(image):
    small = cv2.resize(image, (BINS, 64), interpolation=cv2.INTER_AREA).astype(np.float32)
    # Ignore zenith, nadir logos, constant brightness and large smooth colour gradients.
    mid = small[16:48]
    detail = mid - (np.roll(mid, 2, 1) + np.roll(mid, -2, 1)) * 0.5
    bands = cv2.resize(detail, (BINS, 16), interpolation=cv2.INTER_AREA)
    return bands / max(np.linalg.norm(bands), 1.0)


def candidates(signatures, threshold=THRESHOLD):
    # Circular cross-correlation with the previous images in all 16 latitude bands.
    spectrum = np.fft.rfft(signatures, axis=2).astype(np.complex64)
    conj = spectrum.conj()
    for i, current in enumerate(spectrum):
        if not i:
            continue
        scores = np.fft.irfft(np.einsum("ijk,jk->ik", conj[:i], current), axis=1)
        for j in np.flatnonzero(scores.max(1) >= threshold):
            shift = int(scores[j].argmax())
            yield int(j), i, shift * 360 / BINS, round(float(scores[j, shift]), 4)


def main():
    rows, vectors = [], []
    for tour in read(REPORT / "tours.json")["tours"]:
        for row in lines(REPORT / "scenes" / (tour["key"] + ".jsonl")):
            path = local(row["imageUrl"])
            image = cv2.imread(str(path), cv2.IMREAD_REDUCED_GRAYSCALE_4)
            if image is None:
                raise IOError(path)
            vectors.append(signature(image))
            rows.append(row)
        print(tour["key"], len(rows), flush=True)
    results = []
    for i, j, yaw, score in candidates(vectors):
        results.append(
            dict(
                a=rows[i]["ref"],
                b=rows[j]["ref"],
                shift=yaw,
                score=score,
                grouped=rows[i]["place"] == rows[j]["place"],
            )
        )
    results.sort(key=lambda r: -r["score"])
    save(CACHE / "similarity.json", results)
    print("Pairs", len(results), "across places", sum(not x["grouped"] for x in results))
    for row in results:
        if not row["grouped"] or row["score"] > 0.8:
            print(row)


if __name__ == "__main__":
    main()
