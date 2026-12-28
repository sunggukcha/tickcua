"""Stage a copy of docs with the published arXiv paper. No uploads or network calls."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from verify import ROOT, PAYLOAD, check, digest, manifest, require


def once(text, source, replacement):
    require(text.count(source)==1,'Unexpected source edition or already updated')
    return text.replace(source,replacement,1)


def stage(original, dest, identifier, pdf):
    require(re.fullmatch(r'[0-9]{2}(?:0[1-9]|1[0-2])\.[0-9]{5}(?:v[1-9]\d*)?',identifier),'Invalid arXiv ID')
    require(not dest.exists() and not dest.resolve().is_relative_to(original.resolve()), 'Use a new output path outside docs')
    check(original)
    body=pdf.read_bytes()
    require(body.startswith(b'%PDF-') and len(body)<50_000_000,'Need a PDF below 50 MB')
    text=subprocess.check_output(['pdftotext','-f','1','-l','1','-','-'],input=body).decode()
    first=' '.join(text.split())
    require('A Real-Time Computer-Use Agent with 0.2M Parameters' in first and
            'TickCUA' in first and 'Sungguk Cha' in first,'Not the named TickCUA manuscript')
    require(re.search(r'arXiv:\s*'+re.escape(identifier)+r'(?:v\d+)?\b',first,re.I),'Need the corresponding stamped arXiv PDF')
    source=(original/'index.html').read_text(encoding='utf-8')
    top='https://arxiv.org/abs/'+identifier
    source=once(source,'href="TickCUA.pdf"><span>Paper PDF</span>',f'href="{top}"><span>arXiv</span>')
    source=once(source,'<meta name="citation_title"',f'<meta name="citation_arxiv_id" content="{identifier}">\n<meta name="citation_title"')
    year=2000+int(identifier[:2])
    source=once(source,'  year = {2026},\n  note = {Preprint}',
                f'  year = {{{year}}},\n  eprint = {{{identifier}}},\n  archivePrefix = {{arXiv}},\n  url = {{{top}}}')
    head,tail=source.split(PAYLOAD)
    blob,last=tail.split('</script>',1)
    payload=json.loads(blob)
    payload['downloads']['paper'].update(size=len(body),sha256=digest(body))
    encoded=json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        output=Path(tmp)/'docs'
        shutil.copytree(original,output)
        (output/'index.html').write_text(head+PAYLOAD+encoded+'</script>'+last,encoding='utf-8')
        (output/'TickCUA.pdf').write_bytes(body)
        (output/'SHA256SUMS').write_text(manifest(output))
        check(output)
        output.rename(dest)
    print('Prepared',dest,'with',top)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--id',required=True,help='Identifier printed on the paper')
    args.add_argument('--pdf',type=Path,required=True,help='Paper downloaded after public posting')
    args.add_argument('--out',type=Path,required=True,help='New preview folder, outside docs')
    a=args.parse_args()
    stage(ROOT/'docs',a.out,a.id,a.pdf)
