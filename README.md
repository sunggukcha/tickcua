# TickCUA

**A real-time computer-use agent with 0.2M parameters.**

[Web demo](https://sunggukcha.github.io/tickcua/) · [arXiv:2612.44286](https://arxiv.org/abs/2612.44286) · [PDF](https://arxiv.org/pdf/2612.44286) · [Code](https://huggingface.co/sungguk/TickCUA-0.2M) · [Dataset](https://huggingface.co/datasets/sungguk/TickCUA-Boards) · [BibTeX](docs/TickCUA.bib)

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

## Run it in your browser

[Launch TickCUA](https://sunggukcha.github.io/tickcua/#try) and choose a layout, command, sampling rate and alert duration. Press **Run** to compare both orders. No GPU, account or inference server is required.

The published page uses the author's Google Analytics property. The model runs on your device. The browser keeps the input pixels, predictions and device timings local.

## Project files

The `docs` directory contains the GitHub Pages site, browser runtime, [arXiv PDF](docs/TickCUA.pdf) and examples. Run `python3 tools/verify.py` with Python 3.10 or newer to check the files and their hashes.

- [Training and evaluation code](https://huggingface.co/sungguk/TickCUA-0.2M) · MIT
- [TickCUA Boards](https://huggingface.co/datasets/sungguk/TickCUA-Boards) · 1,188 job lists, 8,316 labeled screens · CC BY 4.0
- [Figure 2 sample](https://huggingface.co/datasets/sungguk/TickCUA-Boards/viewer/default/test?row=34) · replay both alert orders from the paper

The trained agent runs in the browser. To train a local checkpoint, follow the instructions in the code repository. Standalone checkpoints are outside this release.

The Simon Says recording uses [MiniWoB++](https://github.com/Farama-Foundation/miniwob-plusplus). See the [MIT notice](LICENSE-MiniWoB.txt).

## Citation

[Sungguk Cha](https://sunggukcha.github.io/pages/cv.html#tickcua). [*TickCUA: A Real-Time Computer-Use Agent with 0.2M Parameters*](https://arxiv.org/abs/2612.44286). arXiv:2612.44286 [cs.AI], 2026.

```bibtex
@misc{tickcua2026,
  title = {{TickCUA: A Real-Time Computer-Use Agent with 0.2M Parameters}},
  author = {Cha, Sungguk},
  year = {2026},
  eprint = {2612.44286},
  archivePrefix = {arXiv},
  primaryClass = {cs.AI},
  url = {https://arxiv.org/abs/2612.44286}
}
```

[Download the citation](docs/TickCUA.bib) · [Paper and citation](https://sunggukcha.github.io/tickcua/#paper)
