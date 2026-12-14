import {placePhoto} from './site-photos.js'
import {addArrows} from './place-pages.js'
import {placeNotes} from './rose-notes.js'
// Reading key for J. I. Rose (2010), Figure 2, p. 852, doi:10.1086/657397.
// References follow the printed key. Only entries with independent atlas
// notes have a map link. Several numbers describe regions or multiple sites.
// The modern country in the printed legend helps orient the reader.
const countries=[[1,'Iraq'],[18,'Iran'],[19,'Qatar'],[23,'United Arab Emirates'],
 [27,'Oman'],[33,'Yemen'],[39,'Saudi Arabia'],[40,'Israel']]
export const keyEntries=[
 ['Shanidar Cave','Solecki & Solecki (1994)'],
 ['Bisitun','Coon (1951), Dibble (1984)'],
 ['Warwasi','Dibble & Holdaway (1994)'],
 ['Kobeh','Lindly (2005)'],
 ['Ghar-e-Khar','Olszewski & Dibble (1994)'],
 ['Yafteh Cave','Otte et al. (2007)'],
 ['Gar Arjeneh','Olszewski & Dibble (1994)'],
 ['Kunji','Baumler & Speth (1994)'],
 ['Izeh Plain','Niknami et al. (2009)','iran'],
 ['Sarab Syah','Conard et al. (2005, 2006, 2007)'],
 ['Qaleh Bozi','Biglari et al. (2009)'],
 ['Ghar-e-Boof','Conard et al. (2007)'],
 ['Eshkaft-i-Gavi','Rosenberg (1985), Scott & Marean (2009)'],
 ['Bab Anar','Dashtizadeh & Hossaini (2008)'],
 ['Jahrom','Piperno (1972)'],
 ['Jam-o-Riz Plain','Dashtizadeh (2009)','jam'],
 ['Kuhestak','Vita-Finzi & Copeland (1980)'],
 ['Konarak','Vita-Finzi & Copeland (1980)'],
 ['Ras ‘Ushayriq','Al-Naimi (2009)','qatar'],
 ['Jebel Barakah','McBrearty (1993, 1999), Wahida et al. (2009)','barakah'],
 ['Fili','Scott-Jackson et al. (2008, 2009)','fili'],
 ['Jebel Faya Rockshelter','Uerpmann et al. (2009), Marks (2009)','faya'],
 ['Nad al-Thamam','Uerpmann et al. (2009)'],
 ['Wadi Wutayya','Uerpmann et al. (2009)','wutayya'],
 ['Haushi-Huqf','Biagi (1994), Rose (2006), Jagher (2009)'],
 ['Ad Duqm','Jagher (2009)'],
 ['Nejd Plateau','Hawkins & Payne (1963), Pullar (1974), Zarins (2001), Whalen et al. (2002), Rose (2004, 2006), Rose & Usik (2009)'],
 ['Mahra','Amirkhanov (1994, 2006), Rose (2002)'],
 ['Wadi Wa’shah','Crassard (2009)'],
 ['Hadramaut','Caton-Thompson & Gardner (1939), Van Beek et al. (1963), Amirkhanov (1994, 2006), Crassard (2009)'],
 ['Shabwa','Inizan & Ortlieb (1987)'],
 ['‘Asir-Yemeni Highlands','Garbini (1970), de Bayle des Hermens (1976), de Maigret (1984, 1985), Bulgarelli (1988), Fedele (2009)'],
 ['Shi’bat Dihya 1 and Tihama Plain','de Maigret (1986), Whalen & Pease (1991), Whalen & Schatte (1997), Delagnes et al. (2008)'],
 ['Faw Fell assemblage (?)','Edens (2001)'],
 ['Western Province','Zarins et al. (1980, 1981), Whalen et al. (1988)'],
 ['Wadis Dawasir and Tathlith','Zarins et al. (1981), Zarins & Zahrani (1985), Zarins & al-Badr (1986)'],
 ['Saffaqah and Riyadh','Zarins et al. (1982), Whalen et al. (1984), Alsharekh (1995), Petraglia & Alsharekh (2003)'],
 ['Yabrin Oasis and Wadi Sahba','Adams et al. (1977)'],
 ['Northern Province','Parr et al. (1978)'],
 ['Skhul and Qafzeh Caves','Schwarcz et al. (1988), Mercier et al. (1993)']
].map(([name,reference,id],i)=>({number:i+1,name,reference,id,country:countries.find(([last])=>i<last)[1]}))

export const figureNumber=Object.fromEntries(keyEntries.filter(item=>item.id).map(item=>[item.id,item.number]))

export function wireIndex($,locate){
 const picker=$('paperNumber'),toggle=$('indexToggle'),panel=$('paperKey')
 for(const item of keyEntries)picker.add(new Option(item.number+' · '+item.name,item.number))
 const updateIndex=addArrows(picker,$('paperTurn'))
 function choose(number){
  const item=keyEntries[number-1]
  if(!item)return
  picker.value=String(number)
  const [title,story,credit,link]=placeNotes[number]
  $('paperStory').textContent=item.name+', '+item.country
  $('paperQuestion').textContent=title
  placePhoto($('paperDetail'),'rose'+number,$('paperBody'))
  $('paperBody').textContent=story
  $('paperMore').textContent=credit+' →'
  $('paperMore').href=link
  $('paperRef').textContent='Rose’s reference · '+item.reference
  const url=new URL($('paperWide').href)
  url.searchParams.set('place','ref'+number)
  url.hash='explore'
  $('paperWide').href=url.href
  updateIndex()
  $('locateNumber').hidden=!item.id
 }
 function open(visible){
  panel.hidden=!visible
  toggle.setAttribute('aria-expanded',String(visible))
 }
 toggle.onclick=()=>open(panel.hidden)
 picker.onchange=()=>choose(+picker.value)
 $('locateNumber').onclick=()=>{
  const item=keyEntries[+picker.value-1]
  if(item?.id)locate(item.id)
 }
 choose(1)
 return {choose,open}
}
