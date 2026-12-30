"""Stage a copy of docs with the published arXiv paper. No uploads or network calls."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from verify import ARXIV, ROOT, PAYLOAD, check, digest, manifest, require


def stage(original, dest, identifier, pdf):
    require(re.fullmatch(re.escape(ARXIV)+r'(?:v[1-9]\d*)?',identifier),'Expected the published TickCUA ID')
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
    print('Prepared',dest,'with','https://arxiv.org/abs/'+identifier)


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('--id',required=True,help='Identifier printed on the paper')
    args.add_argument('--pdf',type=Path,required=True,help='Paper downloaded after public posting')
    args.add_argument('--out',type=Path,required=True,help='New preview folder, outside docs')
    a=args.parse_args()
    stage(ROOT/'docs',a.out,a.id,a.pdf)
