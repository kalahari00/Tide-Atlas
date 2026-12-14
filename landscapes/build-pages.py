"""Run from landscapes/ with Python 3. Regenerates the regional pages, series
navigation, home section, source index and sitemap entries from local JSON."""
import json,re
from pathlib import Path
from html import escape
keys=[k for k in ('mongolia','turkana','doggerland','bonneville','altiplano','kalahari') if Path(k+'.json').exists()]
root=Path('..')
data={k:json.loads(Path(k+'.json').read_text()) for k in keys}
base='https://kalahari00.github.io/Tide-Atlas/'
def citation(d,index,label='Read the study'):
    return f'<a href="{escape(d["refs"][index][1])}">{label} →</a>'
def ref(row):
    label,url,note=row
    text=escape(note)
    for v in ['4.0','3.0']:
        text=text.replace('CC BY '+v,f'<a href="https://creativecommons.org/licenses/by/{v}/">CC BY {v}</a>')
    return f'<li><a href="{escape(url)}">{escape(label)} →</a><p>{text}</p></li>'
def page(key,i,d):
    stops=''.join(f'<button data-stop="{n}"><small>{t:,} BP</small>{escape(label)}</button>' for n,(t,label,*_) in enumerate(d['stops']))
    read=''.join(f'<article><h3>{escape(title)}</h3><p>{escape(note)}</p>{citation(d,k)}</article>' for title,note,k in d['reading'])
    sources=''.join(map(ref,d['refs']))
    opts=''.join(f'<option value="{j}">{escape(p[0])}</option>' for j,p in enumerate(d['places']))
    lakes=''.join(f'<option value="{j}">{escape(b["name"])}</option>' for j,b in enumerate(d['basins']))
    related=''.join(f'<a data-other="{k}" data-max="{c["start"]}" href="{k}.html">{escape(c["title"])}</a>' for k,c in data.items() if k!=key)
    methods=('Blue shows cells connected to a basin seed at the chosen height on a modern 15 arc-second elevation grid. Areas are approximate. Modern lake surfaces hide their beds and the grid can miss narrow outlets. Lake tests are independent of the ocean.' if lakes else 'The shoreline follows the global curve on modern relief. Regional uplift, subsidence and sediment change can shift the real coastline.')
    sheet='''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#081a26"><meta name="author" content="Salman Akhtar">
<title>{title} · Tide Atlas</title><meta name="description" content="{intro}">
<link rel="canonical" href="{base}{key}.html"><link rel="icon" href="logo.svg">
<link rel="preload" href="fonts/dm-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/source-serif-4-500.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css?atlas=3"><link rel="stylesheet" href="site-photos.css"><link rel="stylesheet" href="landscapes/study.css?v=5"></head>
<body class="survey" data-key="{key}">
<header><a class="brand" href="index.html"><img src="logo.svg" alt="">Tide Atlas™</a>
<div class="spacer"></div><a href="index.html#landscapes" class="allRegions">All regions</a>
<a id="atlasLink" href="atlas.html">World map</a><button id="save" class="gold" disabled>Export map</button></header>
<main><div class="lead"><div class="cap">Landscape {ordinal} &nbsp; / &nbsp; {region}</div>
<h1>{heading}</h1><p>{intro}</p><nav><a href="#explore">Map</a><a href="#places">Place guide</a><a href="#records">Evidence</a><a href="#reading">Field notes</a><a href="#sources">Sources &amp; data</a></nav></div>
<section id="explore" aria-label="Interactive map"><div class="moments" aria-label="Dated stops">{stops}</div>
<div class="layout"><div class="mapPanel"><div class="toolbar"><button id="fit">Region</button><button id="home">Opening view</button><button id="locate">Selected place</button><span class="spacer"></span><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button></div>
{counts}{sceneMenu}<div id="viewport"><canvas id="surface" tabindex="0" aria-label="{title} map. Drag to pan, use arrow keys or zoom controls. Choose places from the guide below."></canvas><div id="loading" role="status">Loading terrain and evidence…</div>
<a href="#places" id="pinLink" hidden></a><div class="scale" id="distance"></div><span id="tag"></span></div>
<div class="clock"><button class="gold" disabled id="play">Play</button><output id="year"></output><span class="spacer"></span><span id="sea"></span></div>
<div class="plotTitle" id="plotTitle"></div><div class="series"><canvas id="graph" aria-label="{chart}"></canvas>
<input id="clock" type="range" min="0" step="1" max="{start}" value="{pos}" aria-label="Years from past to present"></div>
<div class="ticks"><span>{start:,} BP</span><span>Years before 1950</span><span>Today</span></div>
{popup}<div id="featureNote" hidden aria-live="polite"><button aria-label="Close feature" id="closeFeature">×</button><b id="featureTitle"></b><p id="featureBody"></p><a id="featureSource" target="_blank" rel="noopener">Research ↗</a></div>
<div class="layers"><label><input type="checkbox" id="paths" checked> Modern rivers</label><label><input type="checkbox" id="shores" checked> Modern shores</label>
<label><input type="checkbox" id="pins" checked> Gold guide pins</label>{featureControl}</div>
{options}<div id="mapStory"><strong id="changeText"></strong><p id="lookFor"></p></div>
<div id="legend"><span>{legend}</span> <span id="count"></span></div></div>
<aside><section id="phase"><div class="cap" id="period"></div><h2 id="phaseTitle"></h2><p id="explanation"></p><a id="reference" href="#sources">Read source →</a></section>
<section id="basin" {bh}><div class="cap">Local water experiment</div><label for="lake" id="lakeName">Lake surface</label><select id="lake" aria-label="Lake basin" {lh}>{lakes}</select>
<div class="waterLine"><strong id="height"></strong><span id="area"></span></div><input type="range" id="water" aria-label="Local water surface in metres above sea level" step="1">
<div id="heights"></div><button id="auto">Follow timeline</button><p class="minor" id="status"></p></section>
<section id="openPlace"><div class="cap">On the map</div><a href="#places" id="readPlace"></a><p id="previewText"></p></section></aside></div></section>
<section id="places" aria-labelledby="placeTitle">
<div class="guideHead"><div class="cap">Place guide <span id="num"></span></div>
<div class="selector"><button id="prev" aria-label="Previous place">←</button><select id="pick" aria-label="Choose a place">{opts}</select><button id="next" aria-label="Next place">→</button></div>
<a class="photosLink" href="photos.html?region={key}">Regional gallery ↗</a></div>
<div class="guideLayout">
<article><h2 id="placeTitle" aria-live="polite"></h2>
<p id="description"></p><p id="detail"></p></article>
<div id="illustration"></div>
<div class="takeaway"><div class="thread"><h3>Why this place matters</h3><p id="meaning"></p></div>
<div class="actions"><button id="view">Zoom here</button><button id="dateHere"></button><a href="#viewport">Back to map ↑</a></div>
<details class="guideSources"><summary>Research for this stop</summary><div id="guideRefs"></div></details>
<button id="continueGuide"></button>
</div></div></section>
<section class="section" id="records"><div class="cap">From the field</div><h2>{chart}</h2><p>{method}</p>
<div id="samples"></div><p class="minor" id="sampleNote"></p></section>
<section class="section" id="reading"><h2>Reading the landscape</h2><div class="columns">{read}</div></section>
<section class="section" id="compare"><div class="cap">Compare regions</div><h2 id="compareTitle">Visit another landscape</h2><nav>{related}<a href="sahara.html" data-other="sahara">Green Sahara</a><a href="arabia.html" data-other="arabia">Arabia</a></nav>
<p class="minor" id="limits"></p></section>
<section class="section" id="sources"><h2>Sources and methods</h2><p>{methods} Map pins mark general locations across different periods. Choosing a place leaves the year unchanged.</p>
<p class="minor"><a href="photos.html?region={key}">Photographs and figures</a> include individual credits and licenses. They remain separate from map exports. <a href="sources.html#pictures">Image reuse</a></p>
<h3>Reading the layers</h3><p>{methodText}</p><p>Gold circles open illustrated guides. Teal diamonds locate waterways and landforms. Red squares mark additional archaeological or historical places. Each marker has its own time span. Its location is approximate.</p><ol class="bibliography">{contextRefs}</ol><h3>Further reading and datasets</h3><ol class="bibliography">{sources}</ol><p class="minor">Elevation and relief from GEBCO Compilation Group (2025), via GMT. Modern rivers and shores from Natural Earth 1:10m. <a href="sources.html#terrain">Terrain credits</a> · <a href="sources.html#sea-level">Sea-level curve</a> · <a href="landscapes/{key}.json" download>Study settings</a> · <a href="landscapes/{key}-water.json" download>Map data</a>{extra}</p></section>
<footer><a href="index.html#author">Tide Atlas™ · Salman Akhtar</a> <a href="sources.html#credit">Original maps and text · CC BY 4.0</a><a href="index.html#landscapes">All landscapes ↑</a></footer></main>
<div id="toast" hidden role="status"></div><dialog id="modal"><div id="dialogBody"></div></dialog>
<script type="module" src="landscapes/study.js?v=9"></script></body></html>
'''
    control='<label><input id="drainage" type="checkbox" checked><i class="runoff"></i> Possible drainage</label><label><input id="shelfBand" type="checkbox" checked><i class="landband"></i> Former lakebed</label>' if lakes else ''
    sceneMenu='<div class="fieldKey"><label><input type="checkbox" id="geography" checked> <i class="watermark"></i> Water &amp; landforms</label><label><input type="checkbox" id="human" checked><i class="humanmark"></i> Archaeology</label>'+control+'</div>'
    if lakes:
        sceneMenu+='<div class="traceTip">Thin blue lines follow possible tributaries. Thicker lines collect runoff from more land. These paths follow modern slopes through every period.</div>'
    if key=='mongolia':
        sceneMenu+='<div class="beachKey"><label><input type="checkbox" id="ridges" checked> <i></i> Dated beaches</label> <button id="visitRidge">Inspect the ridges</button></div>'
    sceneMenu+='<div class="sceneMenu"><select id="featurePick" aria-label="Explore rivers, basins and sites"></select><button id="featureView">Closer view</button></div>'
    contextRefs=''.join('<li><a href="'+escape(a[7])+'">'+escape(a[0])+' · '+escape(a[6])+' →</a></li>' for a in d['context'])
    methodText='Turquoise lines follow possible runoff down modern GEBCO slopes. To trace a path across rough ground, the model lets hollows fill by up to 15 m. Thick paths collect at least 2,000 km² of land within the calculation. They show where water could run during a wet spell. The date slider changes the lake, not the ground beneath it. Ochre marks terrain between the selected level and the comparison level. It can include other lakes and marshes.' if lakes else 'The buried channels, deltas and marshes come from different surveys and periods. The route layer is a reconstruction for about 11,000 BP. Select a peat sample to see its own age and estimated local sea level.'
    options=counts=popup=''
    featureControl='<label'+('' if d.get('feature') else ' hidden')+'><input type="checkbox" id="features" checked> '+escape(d.get('feature',''))+'</label>'
    if key=='mongolia':
        featureControl=''
        # The guided page keeps its controls and cameras independent of the other studies.
        start=sheet.index('<section id="explore"')
        places=sheet.index('<section id="places"')
        records=sheet.index('<section class="section" id="records"')
        reading=sheet.index('<section class="section" id="reading"')
        guide=Path('dali.tpl').read_text()
        sheet=sheet[:start]+guide+sheet[places:records]+sheet[reading:]
        sheet=sheet.replace('</head>','<link rel="stylesheet" href="landscapes/dali.css?v=1"></head>').replace('study.js?v=9','study.js?v=10')
        counts='''<div class="recordBox"><div class="arrowKey">
<button id="jade" aria-pressed="false"><i></i>Jade from Liaoning</button>
<button id="move" aria-pressed="false"><i></i>Proposed migration</button></div>
<p id="arrowText">Solid teal shows the source and find region of jade. Dashed magenta shows a possible direction of human movement. Choose either to see it on the map.</p><label><input type="checkbox" id="features" aria-controls="gridHelp"> Show archaeological site counts</label><button id="exampleTile">Why does 4 stay 4?</button> <button id="villageTile">From 47 to 334</button>
<div id="gridHelp" hidden><p>Each rectangle is about 21 × 28 km near Dali Lake. The number counts site records whose date range includes <b id="gridDate"></b>. Tap a rectangle to see the periods and source maps behind the number.</p>
<div class="bins" id="bins" aria-label="Matching site records per rectangle"></div>
<p>Pale yellow marks one record. Dark red marks 51 or more. Blank means no matches within the survey. These counts cannot tell us how many people lived here or whether the sites were occupied together.</p></div></div>'''
        popup='<div id="cellInfo" hidden role="status"><button id="hideCell" aria-label="Close site count">×</button><b id="cellTitle"></b><div id="cellText"></div><div id="cellGroups"></div><div id="cellCompare" hidden><button data-example="5900">5,900 BP</button> <button data-example="4200">4,200 BP</button></div><a href="https://doi.org/10.1594/PANGAEA.860072" target="_blank" rel="noopener">Hosner et al. · survey data ↗</a></div>'
    if key=='kalahari':
        sheet=sheet.replace('</head>','<link rel="stylesheet" href="landscapes/pans.css"></head>').replace('study.js?v=9','study.js?v=11')
        sheet=sheet.replace('<a href="#records">Evidence', '<a href="#lake-story">Read the lake story</a><a href="#records">Evidence')
        sheet=sheet.replace('<section id="places"',Path('pans.tpl').read_text()+'<section id="places"')
        sheet=sheet.replace('Read source →</a>', 'Read source →</a> · <a href="#lake-story">What the shells revealed ↓</a>')
    if key=='altiplano':
        options='<div class="layers"><strong>See Tiwanaku</strong><button data-sample="1500">450 CE</button><button data-sample="1450">500 CE</button><button data-sample="1400">550 CE</button></div>'
    if key=='bonneville':
        options='<div class="layers"><button data-stop="1">Before overflow</button><button data-stop="2">After overflow</button><span>1,552 → 1,444 m · threshold test</span></div>'
    if key=='doggerland':
        options='<div class="layers"><label><input type="checkbox" id="routes"> 11,000 BP routes</label><label><input type="checkbox" checked id="points"> Peat samples</label><label><input type="checkbox" id="cores"> 102 boreholes</label></div>'
    sceneOptions=''.join(f'<option value="{i}">{i+1} · {row[0]:,} BP · {escape(d["places"][row[2]][0])}</option>' for i,row in enumerate(d.get('tour',[])))
    dateOptions=''.join(f'<option value="{i}">{t:,} BP · {escape(label)}</option>' for i,(t,label,*_) in enumerate(d['stops']))
    html=sheet.format(sceneOptions=sceneOptions,dateOptions=dateOptions,shoreSource=escape(d['refs'][0][1]),contextRefs=contextRefs,methodText=escape(methodText),sceneMenu=sceneMenu,counts=counts,popup=popup,featureControl=featureControl,options=options,**{k:escape(d.get(k,'')) for k in ['title','intro','region','heading','feature','legend','chart','method']},key=key,ordinal=f'{i:02d}',base=base,stops=stops,start=d['start'],pos=d['start']-d['initial'],opts=opts,lakes=lakes,read=read,related=related,sources=sources,methods=methods,bh='' if lakes else 'hidden',lh='hidden' if len(d['basins'])<2 else '',featureHide='' if d.get('feature') else 'hidden',extra=' · <a href="landscapes/'+d['extra']+'" download>Research layers</a>' if d.get('extra') else '')
    (root/(key+'.html')).write_text(html)
for i,(k,d) in enumerate(data.items(),1):page(k,i,d)

def insert(file,point,block,tag='series'):
    path=root/file
    s=path.read_text()
    start,end=f'<!-- {tag} -->',f'<!-- /{tag} -->'
    if start in s:s=s[:s.index(start)]+s[s.index(end)+len(end)+1:]
    assert s.count(point)==1,point
    path.write_text(s.replace(point,start+'\n'+block+'\n'+end+'\n'+point))
insert('index.html','<a href="sahara.html">Green Sahara</a>','<a href="#landscapes">Changing landscapes</a>','series-menu')
insert('index.html','</head>','<link rel="stylesheet" href="landscapes/collection.css">','series-style')
cards=''.join(f'<a href="{k}.html"><img loading="lazy" alt="" width="480" height="222" src="landscapes/{k}.svg"><span><small>{i:02d} &nbsp; / &nbsp; {escape(d["region"])}</small><b>{escape(d["title"])} →</b>{escape(d["tag"])}</span></a>' for i,(k,d) in enumerate(data.items(),1))
insert('index.html','<section class="story dryasStory"',f'<section id="landscapes"><div class="eyebrow">Regional studies</div><h2>Changing landscapes of human prehistory</h2><p>Follow changing shores through 52 illustrated stops. Choose a place to see what people left behind, or carry the same year from one map to another.</p><div class="landscapeCards">{cards}</div></section>')
insert('sources.html','<li><a href="#submerged">','<li><a href="#landscapes">Changing landscapes</a></li>','series-nav')
entries=''.join(f'<article id="study-{k}"><h3><a href="{k}.html#sources">{escape(d["title"])} · sources and methods</a></h3><p>{escape(d["credit"])}</p><p>{escape(d["method"])}</p></article>\n' for k,d in data.items())
insert('sources.html','<section id="submerged">','<section id="landscapes"><h2>Changing landscapes</h2><p>Each chapter lists its publications, data transformations and credits. GEBCO 2025 terrain tests use 15 arc-second tiles. Natural Earth 5.0.0 supplies simplified rivers and lake edges. The local water experiments are independent of the global sea-level curve. Source licences apply to the individual data layers.</p>'+entries+'</section>')
def sitemap_row(k):
    pictures=''.join(f'<image:image><image:loc>{base}photos/{g["image"]}.webp</image:loc></image:image>' for g in data[k]['guide'].values() if g.get('image'))
    pictures+=''.join(f'<image:image><image:loc>{base}photos/{name}.webp</image:loc></image:image>' for name in data[k].get('paperImages',{}).values())
    return f'  <url><loc>{base}{k}.html</loc><priority>0.8</priority>{pictures}</url>'
insert('sitemap.xml','</urlset>','\n'.join(map(sitemap_row,keys)))
