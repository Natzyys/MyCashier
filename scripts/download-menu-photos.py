"""Download attributed Wikimedia Commons menu photos for the local demo."""
import hashlib, html, io, json, pathlib, time, urllib.parse, urllib.request
from PIL import Image, ImageOps

MENU = {
    "espresso": "Espresso Coffee 01.jpg",
    "americano": "Americano.jpg",
    "cappuccino": "Cappuccino latte art 2006-04-14.jpg",
    "latte": "Latte Art Coffee.jpg",
    "iced-latte": "Iced Latte.jpg",
    "mocha": "Caffè Mocha by Phil.jpg",
    "matcha": "Creamy Matcha Latte.jpg",
    "chocolate": "Classic Iced Chocolate - MOGUMOGU 2025-04-16.jpg",
    "croissant": "Croissant.jpg",
    "brownie": "Chocolate brownie.jpg",
}
out = pathlib.Path("src/assets/menu")
out.mkdir(parents=True, exist_ok=True)
def fetch(url):
    for attempt in range(5):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"MyCashierDemo/1.0 (coffee menu demo)"})
            return urllib.request.urlopen(req,timeout=60).read()
        except Exception:
            if attempt==4: raise
            time.sleep(3*(attempt+1))
credits=[]
for slug,title in MENU.items():
    params=urllib.parse.urlencode({"action":"query","format":"json","titles":"File:"+title,
        "prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":500})
    result=json.loads(fetch("https://commons.wikimedia.org/w/api.php?"+params))
    page=next(iter(result["query"]["pages"].values()))
    info=page["imageinfo"][0]
    meta=info.get("extmetadata",{})
    if not (out/(slug+".jpg")).exists():
        image=Image.open(io.BytesIO(fetch(info.get("thumburl",info["url"]).split("?")[0])))
        image=ImageOps.exif_transpose(image).convert("RGB")
        image=ImageOps.fit(image,(640,480),method=Image.Resampling.LANCZOS)
        image.save(out/(slug+".jpg"),quality=86,optimize=True)
    value=lambda key: html.unescape(meta.get(key,{}).get("value",""))
    credits.append({"image":slug+".jpg","title":page["title"],"source":info["descriptionurl"],
        "license":value("LicenseShortName"),"licenseUrl":value("LicenseUrl"),
        "artist":value("Artist"),"changes":"Cropped and resized to 640 × 480."})
    print(slug,credits[-1]["license"],flush=True)
    pathlib.Path("docs/menu-photo-credits.json").write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding="utf-8")
    time.sleep(1)
pathlib.Path("docs/menu-photo-credits.json").write_text(json.dumps(credits,ensure_ascii=False,indent=2),encoding="utf-8")
