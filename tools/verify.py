"""Verify the static project page, local recordings and PDF without any network access."""
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import argparse
import json
import re

ROOT=Path(__file__).resolve().parents[1]
BASE='https://sunggukcha.github.io/tickcua/'
HUB='https://huggingface.co/sungguk/TickCUA-0.2M'
DATA='https://huggingface.co/datasets/sungguk/TickCUA-Boards'
ARXIV='2612.44286'
PAPER='https://arxiv.org/abs/'+ARXIV
TAG='G-7VG8HLWH7D'
PRIMARY='5fa6072fa5bccb6eefb1a50412d48d82dd7cba7e0a23d2679f8d88569c07e713'
PAYLOAD='<script id="payload" type="application/json">'


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(body):
    return sha256(body).hexdigest()


def manifest(root):
    values={}
    for f in sorted(root.rglob('*')):
        require(not f.is_symlink(), 'Unexpected symlink')
        if f.is_file() and f!=root/'SHA256SUMS':
            values[f.relative_to(root).as_posix()]=digest(f.read_bytes())
    return ''.join(v+'  '+k+'\n' for k,v in values.items())


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.links=set()
        self.scripts=[]

    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if 'id' in d:
            require(d['id'] not in self.ids,'Duplicate id '+d['id'])
            self.ids.add(d['id'])
        if tag=='a' and 'href' in d:
            self.links.add(d['href'])
        if tag=='script' and d.get('type') not in ('text/plain','application/json'):
            self.scripts.append(d.get('src'))


def check(root):
    require(manifest(root)==(root/'SHA256SUMS').read_text(),'Stale site manifest')
    source=(root/'index.html').read_text(encoding='utf-8')
    require('Anonymous Authors' not in source and 'Sungguk Cha' in source,'Wrong paper edition')
    require('rel="canonical" href="'+BASE+'"' in source,'Incorrect Pages URL')
    require('property="og:image" content="'+BASE+'preview.png"' in source,'Missing share card')
    require('script-src \'self\' \'wasm-unsafe-eval\' https://www.googletagmanager.com' in source,'Unexpected script policy')
    require('G-' not in source.split('<style>')[0],'The GA tag belongs in the separate gated script')
    require(not re.search(r'127\.0\.0\.1|local[h]ost|[/]home[/]|hf_[A-Za-z0-9]{24,}|[\uac00-\ud7a3]',source),'Unexpected private marker or language')
    tag=(root/'analytics.js').read_text(encoding='utf-8')
    require(TAG in tag and "location.origin !== 'https://sunggukcha.github.io'" in tag and
            "'/tickcua/'" in tag and 'navigator.doNotTrack' in tag,'Analytics gate')
    links=Links()
    links.feed(source)
    require(set(links.scripts)=={'./analytics.js','./app.js?v='+ARXIV},'Unexpected active script')
    require({'watch','try','paperPair','motion','results','method','paper'}<=links.ids,'Missing section')
    for href in links.links:
        if href.startswith('#'):
            require(href[1:] in links.ids,'Broken anchor '+href)
        elif not href.startswith('https://'):
            require((root/href).is_file(),'Missing file '+href)
    require({HUB, DATA, PAPER, 'TickCUA.pdf', 'TickCUA.bib'} <= links.links, 'Missing research material')
    require(f'name="citation_arxiv_id" content="{ARXIV}"' in source, 'Missing arXiv ID')
    require(f'name="citation_pdf_url" content="https://arxiv.org/pdf/{ARXIV}"' in source, 'Wrong PDF URL')
    bib=(root/'TickCUA.bib').read_text(encoding='utf-8').strip()
    require('eprint = {'+ARXIV+'}' in bib and PAPER in bib and 'primaryClass = {cs.AI}' in bib, 'Incorrect BibTeX')
    require('<pre id="paperBib" dir="ltr">'+bib+'</pre>' in source, 'The two citation formats differ')
    data=json.loads(source.split(PAYLOAD)[1].split('</script>',1)[0])
    require(data['weightSha']==PRIMARY and len(data['clips'])==6,'Wrong checkpoint or films')
    expected={'index.html','.nojekyll','app.js','analytics.js','TickCUA.pdf','TickCUA.bib','preview.png','SHA256SUMS'}
    for entry in data['clips']:
        for which, checksum in [('preview','posterSha'),('url','sha256')]:
            filename=entry[which]
            require(re.fullmatch(r'media/[a-z0-9-]+\.(mp4|jpg)',filename),'Unexpected media path')
            require(digest((root/filename).read_bytes())==entry[checksum],filename)
            expected.add(filename)
    require(expected=={f.relative_to(root).as_posix() for f in root.rglob('*') if f.is_file()},'Unexpected site file')
    pdf=(root/'TickCUA.pdf').read_bytes()
    require(pdf.startswith(b'%PDF-') and digest(pdf)==data['downloads']['paper']['sha256'] and len(pdf)==data['downloads']['paper']['size'],'Paper mismatch')
    require(set(data['downloads'])=={'paper','data'}, 'Unexpected download')
    require(data['downloads']['paper']['href']=='TickCUA.pdf', 'Incorrect paper file')
    require(data['downloads']['data']['href']==DATA+'/resolve/main/tickcua-npz-v1.zip', 'Missing public data')
    require(data['downloads']['data']['sha256']=='92633ff27e929923e28798c4a9ae367604692c704db4646ee733824d0fa5ff1f', 'Incorrect dataset digest')
    print('Verified',len(expected),'files,',len(links.ids),'page IDs, six films and',digest(pdf)[:12])


if __name__=='__main__':
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument('docs',type=Path,nargs='?',default=ROOT/'docs')
    check(arg.parse_args().docs)
