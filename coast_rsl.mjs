// Relative sea level from De Groeve et al. (2022), https://doi.org/10.1111/geb.13573
// https://doi.org/10.21942/uva.20029991.v2 — CC BY 4.0, sampled at 1°, rounded to 0.25 m.
// This is an independent regional reconstruction, not a correction to the Lambeck curve.
export async function openRegionalLevel(url = new URL('./coast_rsl.gz', import.meta.url)) {
  const file = await fetch(url);
  if (!file.ok) throw new Error('Regional levels are unavailable.');
  let buf = await file.arrayBuffer();
  if (new Uint8Array(buf)[0] === 31) {
    const raw = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    buf = await new Response(raw).arrayBuffer();
  }
  const grid = new Int16Array(buf), slice = 181 * 360;
  if (grid.length !== 53 * slice) throw new Error('Incomplete regional data.');
  for (let k=0; k < grid.length; k+=360) {
    for (let x=1; x<360; ++x) grid[k+x] += grid[k+x-1];
  }
  for (let i=slice; i<grid.length; ++i) grid[i] += grid[i-slice];
  return function regionalLevel(lat, lon, bp) {
    if (bp == null || !Number.isFinite(lat+lon+bp) || bp<0 || bp>26000 || Math.abs(lat)>90) return null;
    const x=((lon+180)%360+360)%360, y=90-lat;
    const x0=x|0, x1=(x0+1)%360, y0=Math.min(y|0,179);
    const t=bp/500, t0=Math.min(t|0,51), v=t-t0;
    const dx=x-x0, dy=y-y0;
    const i=t0*slice+y0*360, j=i+slice;
    const z0=(1-dy)*((1-dx)*grid[i+x0]+dx*grid[i+x1])+dy*((1-dx)*grid[i+360+x0]+dx*grid[i+360+x1]);
    const z1=(1-dy)*((1-dx)*grid[j+x0]+dx*grid[j+x1])+dy*((1-dx)*grid[j+360+x0]+dx*grid[j+360+x1]);
    return (z0+v*(z1-z0))*.25;
  }
}
