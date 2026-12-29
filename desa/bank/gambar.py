"""Pictures for the bank: the same surfaces, saved smaller."""
import glob
import os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f"{H}/files", exist_ok=True)
jobs = [(f, os.path.basename(f), 80 if "relief" in f else 84) for f in glob.glob(f"{H}/../kulit/*.jpg")]
jobs += [(f"{H}/../kulit/{n}.png", f"{n}.jpg", 95) for n in ("lahan-a", "lahan-b")]


def save(j):
    f, name, q = j
    exact = "relief" in name or "lahan" in name or "noda" in name
    Image.open(f).convert("RGB").save(f"{H}/files/{name}", "JPEG", quality=q, optimize=True, progressive=True, subsampling=0 if exact else 2)
    return os.path.getsize(f"{H}/files/{name}")


with ThreadPoolExecutor(12) as e:
    print(len(jobs), "pictures,", round(sum(e.map(save, jobs)) / 1e6, 1), "MB")
