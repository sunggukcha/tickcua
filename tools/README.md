# Maintaining the paper link

The project page links to [arXiv:2612.44286](https://arxiv.org/abs/2612.44286) and keeps a copy of the official PDF at the stable `TickCUA.pdf` path. Its visible BibTeX and the downloadable `TickCUA.bib` agree. The repository also includes `CITATION.cff` for GitHub.

To refresh the PDF for a later revision, download the stamped arXiv PDF, then run these commands from the repository root with Python 3.10 or newer and Poppler’s `pdftotext`. Set `ARXIV_PDF` to the downloaded file. Include the version suffix in `--id` to check a specific version.

```sh
python3 tools/attach_arxiv.py --id 2612.44286 --pdf "$ARXIV_PDF" --out staging/docs
python3 tools/verify.py staging/docs
```

The tool validates the paper and stages the replacement PDF, download size and hashes in a new directory. It leaves the live source in `docs` untouched. The unversioned links always open the current arXiv record. If the title, authors or abstract change, update the page metadata, displayed text, BibTeX and repository citation before publishing.
