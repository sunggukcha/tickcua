# TickCUA

**A real-time computer-use agent with 0.2M parameters.**

[Web demo](https://sunggukcha.github.io/tickcua/) · [Companion paper](docs/TickCUA.pdf) · [Hugging Face](https://huggingface.co/sungguk/TickCUA-0.2M)

[![TickCUA sees the same final job list and clicks different reports after two orders of alerts.](docs/preview.png)](https://sunggukcha.github.io/tickcua/)

> Open the report for the first job that fails.

Two jobs briefly flash a failure alert. The alerts disappear and the list sorts. Reversing the alerts changes the correct click, even though the final screenshots match pixel for pixel. A small agent can remember the job, find it again and wait for the button to activate.

## Try it

* [Watch the two orders](https://sunggukcha.github.io/tickcua/#watch) or [open the paired clip](docs/media/00-paired.mp4). The playback uses the recorded timings and clicks, with matching RGB inputs.
* [Inspect Figure 2](https://sunggukcha.github.io/tickcua/#paperPair). Step through the original test images, hide the annotations and compare the final screens.
* [Run the agent locally](https://sunggukcha.github.io/tickcua/#try). Change the command, sampling rate or alert length. The model runs inside a browser worker on supplied screens. It cannot control your desktop.
* [Compare public baselines](https://sunggukcha.github.io/tickcua/#results). Switch between deadline-aware and untimed scoring. [Inspect a failure](https://sunggukcha.github.io/tickcua/#failureStudy) when the requested job disappears.
* [Follow a moving target](https://sunggukcha.github.io/tickcua/#motion). This separate policy trained on Moving Items and transferred to Chase Circle with its weights frozen.

## What the numbers measure

TickCUA processes a decoded 10 Hz stream on one CPU core. In a separate live Chromium test, two inference threads opened 1,151 of 1,152 requested reports within 600 ms of activation.

On 512 new fixed-column lists, each policy ran four commands in both alert orders. A pair passes only if both first clicks are correct and timely. Each score averages three fits with 2,048 pairs per fit.

| Policy | Deployed parameters relative to TickCUA | Both orders correct within 600 ms | Mean GPU time per matched frame |
|---|---:|---:|---:|
| TickCUA | 1× | 97.51% | 1.89 ms |
| Qwen3-VL-2B with LoRA | 9,869× | 98.86% | 19.37 ms |

Both policies trained on 256 lists. TickCUA also received position, event, identity and memory labels. The GPU comparison uses matched histories through activation. The browser loads the separate primary checkpoint. The task fixes the name column and selects one of four commands. Moving that column can break recognition.

## Local preview

Use Python 3.10 or newer in this checkout. The commands verify the static site and serve it on the current computer.

~~~sh
python3 tools/verify.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
~~~

Open [the local site](http://127.0.0.1:8080/). The preview needs no GPU, account or inference server. The published GitHub Pages URL uses the author's Google Analytics property. The tag stays off on local previews. Screen inputs, model outputs and device timing remain in the browser.

## Project files

The site is built for the main branch's docs directory. It includes the browser runtime and examples. Training code, data and standalone model weights have a separate [Hugging Face home](https://huggingface.co/sungguk/TickCUA-0.2M). That repository is reserved for the forthcoming release.

The Simon Says recording uses [MiniWoB++](https://github.com/Farama-Foundation/miniwob-plusplus). See the [MIT notice](LICENSE-MiniWoB.txt).

[Sungguk Cha](https://sunggukcha.github.io/) · [Paper and citation](https://sunggukcha.github.io/tickcua/#paper)
