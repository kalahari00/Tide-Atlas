<section id="explore" aria-label="Green Mongolia story and map">
<div id="storyBox" class="tourLayout">
<div class="mapPanel">
<div class="toolbar">
<button id="home">Dali Lake</button><button id="fit">Region</button><button id="locate">This stop</button>
<span class="spacer"></span><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button>
</div>
<div id="viewport"><canvas id="surface" tabindex="0" aria-label="Dali Lake map. Drag to pan, use arrow keys or zoom controls."></canvas><div id="loading" role="status">Loading terrain and evidence…</div>
<a href="#places" id="pinLink" hidden></a><div class="scale" id="distance"></div><span id="tag"></span></div>
<nav class="tourNav" aria-label="Story controls">
<button id="storyBack" aria-label="Previous scene">← Back</button>
<div class="tourPosition"><span id="part" class="cap"></span><div class="tourMeter" aria-hidden="true"><i id="progress"></i></div></div>
<button id="storyNext" class="gold">Next →</button>
</nav>
<div class="clock"><button class="gold" disabled id="play">Play</button><output id="year"></output><span class="spacer"></span><span id="sea"></span></div>
<div class="tourClock"><input id="clock" type="range" min="0" step="1" max="{start}" value="{pos}" aria-label="Years from past to present"></div>
<div class="ticks"><span>{start:,} BP</span><span>Years before 1950</span><span>Today</span></div>
<div class="timeChoose"><label for="timeJump">Jump to a date</label><select id="timeJump"><option value="">Choose a period</option>{dateOptions}</select></div>
{popup}<div id="featureNote" hidden aria-live="polite"><button aria-label="Close feature" id="closeFeature">×</button><b id="featureTitle"></b><p id="featureBody"></p><a id="featureSource" target="_blank" rel="noopener">Research ↗</a></div>
</div>
<article id="storyText">
<label class="cap" for="scenePick">Follow the story</label>
<select id="scenePick" aria-label="Choose a story stop"><option value="" disabled>Exploring the map</option>{sceneOptions}</select>
<div id="chapterText" aria-live="polite">
<h2 id="scene"></h2><p id="sceneBody"></p>
</div>
<section id="phase" hidden><div class="cap" id="period"></div><h2 id="phaseTitle"></h2><p id="explanation"></p><a id="reference" href="#sources">Read source →</a></section>
<figure id="regionFigure">
<canvas id="locator" role="img" aria-label="Regional map of the steppe"></canvas>
<figcaption id="regionCaption"></figcaption>
</figure>
<div id="secondHalf">
<p id="sceneMore"></p>
<div class="sceneLinks"><a href="#places" id="scenePlace"></a><details><summary>Sources</summary>
<a id="sceneRef" href="#sources" target="_blank" rel="noopener"></a><a id="sceneMoreRef" hidden target="_blank" rel="noopener"></a></details></div>
</div>
<div id="openPlace" hidden><a href="#places" id="readPlace"></a><p id="previewText"></p></div>
</article>
</div>
<section id="records" aria-labelledby="ridgeHeading">
<div class="ridgeGrid"><div>
<div class="cap">Evidence · 13 dated beaches</div><h2 id="ridgeHeading">{chart}</h2>
<p class="ridgeIntro">Choose a gold dot to see where the water reached. Each horizontal bar shows the uncertainty in a beach’s age.</p>
<div class="plotTitle" id="plotTitle" hidden></div>
<canvas id="graph" tabindex="0" aria-label="Lake elevation by age. Use the left and right arrow keys to step between beach records, or choose from the list."></canvas>
</div>
<div class="ridgeReadout">
<label for="ridgePick" id="ridgeLabel">Shoreline record</label><select id="ridgePick"></select>
<p id="sampleNote" role="status"></p>
<dl><div><dt>Reconstructed area</dt><dd id="recordArea"></dd></div><div><dt>Water volume</dt><dd id="recordVolume"></dd></div><div><dt>Lake elevation</dt><dd id="recordLevel"></dd></div></dl>
<div id="shoreRead"><a href="#viewport" id="returnMap">See on map ↑</a><a href="{shoreSource}" target="_blank" rel="noopener">Han, 2019 ↗</a></div></div></div>
<details class="interpret"><summary>How to read the old beaches</summary><p>{method}</p></details>
</section>
<details id="toolsPanel" class="controlDrawer">
<summary>Lake level experiment <span id="waterPreview"></span></summary>
<section id="basin"><div><label for="water" id="lakeName">Dali Lake</label><select id="lake" aria-label="Lake basin" hidden>{lakes}</select>
<div class="waterLine"><strong id="height"></strong><span id="area"></span></div><input type="range" id="water" aria-label="Local water surface in metres above sea level" step="1">
<div id="heights" hidden></div><button id="auto">Follow timeline</button><p class="minor" id="status"></p></div>
<div id="mapStory"><strong id="changeText"></strong><p id="lookFor"></p></div>
</section></details>
<details id="layerPanel" class="controlDrawer">
<summary>Map layers and site counts <span>Rivers, sites and routes</span></summary>
<div class="layerGrid"><div>{sceneMenu}
<div class="layers"><label><input type="checkbox" id="paths" checked> Modern rivers</label><label><input type="checkbox" id="shores" checked> Modern shores</label><label><input type="checkbox" id="pins" checked> Gold guide pins</label></div>
<div id="legend"><span>{legend}</span> <span id="count"></span></div></div>
{counts}</div>
</details>
</section>
