import os, glob
from playwright.sync_api import sync_playwright

FRAMES_DIR = "C:/Users/USER/Documents/Software Development/AI SaaS/Basis/.frames_tmp"
OUT_GIF = "C:/Users/USER/Documents/Software Development/AI SaaS/Basis/public/screenshots/walkthrough.gif"
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
MINT = "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh"

os.makedirs(FRAMES_DIR, exist_ok=True)
for f in glob.glob(os.path.join(FRAMES_DIR, "*.png")):
    os.remove(f)

frame_no = [0]
def snap(page):
    frame_no[0] += 1
    page.screenshot(path=os.path.join(FRAMES_DIR, f"frame_{frame_no[0]:04d}.png"))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 900})

    def run(url, seconds=3, scroll=0):
        page.goto(url, wait_until="networkidle")
        for _ in range(seconds * 2):
            snap(page)
            if scroll:
                page.mouse.wheel(0, scroll // (seconds * 2))
            page.wait_for_timeout(500)

    run("http://localhost:3001/", 3, 600)
    run("http://localhost:3001/radar", 3, 800)
    run(f"http://localhost:3001/ticket/{MINT}", 4, 600)
    run("http://localhost:3001/wallet", 3, 400)
    run("http://localhost:3001/share/nvdax/10000", 2, 0)

    browser.close()

print("captured", frame_no[0], "frames")
os.system(f'ffmpeg -y -framerate 2 -i "{FRAMES_DIR}/frame_%04d.png" -vf "scale=960:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer" -loop 0 "{OUT_GIF}"')
print("done")