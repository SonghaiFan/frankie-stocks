# -*- coding: utf-8 -*-
"""Turn the base build into a source-backed bilingual visual essay."""
from pathlib import Path
import html, json, re, shutil, hashlib
H=html.escape

def redesign(repo,out):
    content=json.loads((repo/'site/landing.json').read_text())
    cfg=json.loads((repo/'site/project.json').read_text())
    shutil.copy(repo/'site/landing.css',out/'landing.css')
    for lang,c in content.items():
        zh=lang=='zh'; path=out/('zh/index.html' if zh else 'index.html'); pre='../' if zh else './'
        old=path.read_text()
        # Keep canonical/metadata and the approved family navigation, remove old UI-tour assets.
        head=old.split('</head>')[0]
        head=re.sub(r'<link[^>]*rel="stylesheet"[^>]*>','',head)
        head=re.sub(r'<title>.*?</title>',f'<title>Stocks | {"地平线图背后的比较方法" if zh else "The choices behind a horizon chart"}</title>',head)
        head=re.sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{H(c["intro"],quote=True)}">',head)
        head+=f'<link rel="stylesheet" href="{pre}landing.css"></head>'
        footer=old[old.index('<footer'):old.index('</footer>')+9]
        footer=re.sub(r'<span>.*?</span>',f'<span>{H(c["footer"])}</span>',footer)
        family=re.search(r'<nav aria-label="Frankie projects".*?</nav>',old,re.S)
        nav=''.join(f'<a href="#{id}">{H(label)}</a>' for id,label in zip(['chart','use','assumptions','start'],c['nav']))
        header=f'<a class="skip" href="#main">{H(c["skip"])}</a><header class="masthead"><a class="brand" href="{pre}"><picture><source media="(prefers-color-scheme:dark)" srcset="{pre}frankie-stocks-lockup-dark.svg"><img src="{pre}frankie-stocks-lockup.svg" width="180" height="42" alt="Frankie Stocks"></picture></a><nav aria-label="{"页面导航" if zh else "Page navigation"}">{nav}</nav><div class="languages"><a href="{pre}" lang="en" {"aria-current=page" if not zh else ""}>EN</a><a href="{pre}zh/" lang="zh-CN" {"aria-current=page" if zh else ""}>中文</a></div></header>'
        hero=f'<section class="opening"><div class="opening-copy"><p class="eyebrow">{H(c["eyebrow"])}</p><h1>{"<br>".join(H(s) for s in c["title"].splitlines())}</h1><p class="intro">{H(c["intro"])}</p><a class="app-link" href="{cfg["app_url"]}">{H(c["open"])} <span aria-hidden="true">↗</span></a></div><figure class="app-visual"><div class="app-window"><img src="{pre}media/dashboard.png" width="1468" height="1247" alt="{"Stocks 真实应用的历史截图，显示正负变化的分层地平线条带" if zh else "Earlier real Stocks interface showing layered positive and negative horizon strips"}" fetchpriority="high"></div><figcaption>{H(c["caption"])}</figcaption></figure></section>'
        def cite(text):
            return re.sub(r'\[([1-4](?:, [1-4])*)\]',lambda m:'<sup>'+', '.join(f'<a href="#source-{n}">[{n}]</a>' for n in m[1].split(', '))+'</sup>',H(text))
        sections=[]
        for i,((label,title,paras),id) in enumerate(zip(c['chapters'],['chart','use','assumptions','start'])):
            extra=''
            if i==1:
                rulers=[]
                for name,values in zip(c['rulerLabels'],[[0,.236,.382,.618,1],[0,.25,.5,.75,1]]):
                    bands=''.join(f'<span style="flex:{values[j+1]-values[j]};--level:{j}" aria-hidden="true"></span>' for j in range(4))
                    ticks=''.join(f'<span style="left:{v*100}%">{v:g}</span>' for v in values)
                    rulers.append(f'<div class="ruler-row"><p>{H(name)}</p><div class="band-ruler">{bands}</div><div class="ruler-values">{ticks}</div></div>')
                extra=f'<figure class="encoding"><h3>{H(c["rulerTitle"])}</h3><p class="figure-note">{H(c["rulerNote"])}</p>{"".join(rulers)}</figure>'
            if i==3:extra='<ol class="flow">'+''.join(f'<li><span>0{j+1}</span>{H(t)}</li>' for j,t in enumerate(c['flow']))+'</ol>'
            sections.append(f'<section class="chapter" id="{id}"><div class="chapter-heading"><p class="eyebrow">{H(label)}</p><h2>{H(title)}</h2></div><div class="prose">'+''.join(f'<p>{cite(p)}</p>' for p in paras)+extra+'</div></section>')
        base='https://github.com/'+cfg['repository']+'/blob/main/'
        urls=['https://idl.uw.edu/papers/horizon',base+'src/components/HorizonRow.tsx',base+'src/routes/index.tsx',base+'src/lib/stocks.ts']
        sources=''.join(f'<li id="source-{i+1}"><span>0{i+1}</span><a href="{u}">{H(t)} ↗</a></li>' for i,(t,u) in enumerate(zip(c['sourceLabels'],urls)))
        ending=f'<section class="closing" id="screens"><h2>{H(c["endTitle"])}</h2><p>{H(c["end"])}</p><h3>{H(c["sources"])}</h3><ol class="sources">{sources}</ol><a class="research-link" href="{base}site/RESEARCH.md">{"研究记录与证据" if zh else "Research notes & claim ledger"} ↗</a></section>'
        page=head+'<body>'+header+'<main id="main">'+hero+''.join(sections)+ending+'</main>'+footer+(family[0] if family else '')+'</body></html>'
        def version(m):
            asset=(path.parent/m[2]).resolve()
            return m[1]+m[2]+'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:10]+m[3] if asset.is_file() else m[0]
        page=re.sub(r'((?:href|src)=")([^"]+\.css)(")',version,page)
        path.write_text(page)
