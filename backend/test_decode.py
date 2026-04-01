import os
import glob
from pyzbar.pyzbar import decode
from PIL import Image

folder = '/Users/amanvijay/.gemini/antigravity/brain/6834310f-aa65-4a74-babf-907061155b33/'
files = glob.glob(folder + 'media*.png')
for f in files:
    try:
        img = Image.open(f)
        barcodes = decode(img)
        if barcodes:
            print(f"File {os.path.basename(f)} decoded: {barcodes[0].data.decode('utf-8')}")
    except Exception as e:
        print(f"Error on {f}: {e}")
