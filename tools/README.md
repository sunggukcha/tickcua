# Maintaining the paper link

The web page uses a stable local PDF for downloads. After the preprint appears on arXiv, the following command takes the published ID and its stamped PDF, verifies their identity and creates a new preview folder. It updates the top paper link, citation metadata, BibTeX, downloadable file and SHA-256 digests together. Python 3.10 or newer and Poppler's pdftotext are required.

~~~sh
python3 tools/attach_arxiv.py --id "$ARXIV_ID" --pdf "$ARXIV_PDF" --out staging/docs
python3 tools/verify.py staging/docs
~~~

The current pages in docs are unchanged. Check the new top link, downloaded PDF and citation in the staged preview. The staged site can replace docs in a subsequent release.
