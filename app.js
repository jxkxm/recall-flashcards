const STORE_KEY = "recall-flashcards-v1";
const $ = (id) => document.getElementById(id);
const todayKey = () => new Date().toISOString().slice(0,10);
const now = () => Date.now();
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(now()) + Math.random().toString(16).slice(2));
const defaultData = () => ({decks:[{id:uid(),name:"My first deck",cards:[]}],reviews:[]});
let data = loadData(), currentDeckId = null, editingCardId = null, editingDeckId = null;
let queue = [], queueIndex = 0, currentCard = null, revealed = false, toastTimer;

function loadData(){try{const x=JSON.parse(localStorage.getItem(STORE_KEY));if(x&&Array.isArray(x.decks))return x;}catch(e){}return defaultData();}
function save(){localStorage.setItem(STORE_KEY,JSON.stringify(data));}
function deckById(id){return data.decks.find(d=>d.id===id);}
function allCards(){return data.decks.flatMap(d=>d.cards.map(c=>({...c,deckId:d.id,deckName:d.name})));}
function dueCards(deckId=null){return allCards().filter(c=>(!deckId||c.deckId===deckId)&&(!c.due||c.due<=now()));}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200);}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.nav===id));if(id==="homeView")renderHome();if(id==="settingsView"){} }
function renderHome(){
 const cards=allCards(), due=dueCards(), reviewed=data.reviews.filter(r=>r.day===todayKey()).length;
 $("dueCount").textContent=due.length;$("totalCards").textContent=cards.length;$("learnedCards").textContent=cards.filter(c=>c.reps>0).length;$("reviewedToday").textContent=reviewed;
 const list=$("deckList");list.innerHTML="";
 if(!data.decks.length){list.innerHTML='<div class="empty-state"><p class="muted">No decks yet. Create your first one.</p></div>';}
 data.decks.forEach((d,i)=>{const count=dueCards(d.id).length;const b=document.createElement("button");b.className="deck-item";b.innerHTML=`<span class="deck-symbol">${["📚","🌍","💡","📝"][i%4]}</span><span class="deck-info"><strong></strong><small>${d.cards.length} cards</small></span><span class="due-pill">${count} due</span>`;b.querySelector("strong").textContent=d.name;b.addEventListener("click",()=>openDeck(d.id));list.appendChild(b);});
 $("startReviewBtn").textContent=due.length?`Study ${due.length} due card${due.length===1?"":"s"} →`:"No cards due right now";
 $("startReviewBtn").disabled=!due.length;$("startReviewBtn").style.opacity=due.length?1:.55;
}
function openDeck(id){currentDeckId=id;const d=deckById(id);if(!d)return; $("deckTitle").textContent=d.name;$("deckSummary").textContent=`${d.cards.length} cards · ${dueCards(id).length} due`;renderCardList();showView("deckView");}
function renderCardList(){const d=deckById(currentDeckId);const list=$("cardList");list.innerHTML="";if(!d.cards.length){list.innerHTML='<p class="muted">No cards yet. Add your first flashcard.</p>';return;}d.cards.forEach(c=>{const row=document.createElement("div");row.className="card-row";const words=document.createElement("div");words.className="words";const front=document.createElement("strong"),back=document.createElement("small");front.textContent=c.front;back.textContent=c.back;words.append(front,back);const edit=document.createElement("button");edit.className="mini-action";edit.textContent="Edit";edit.onclick=()=>openCardDialog(c.id);row.append(words,edit);list.appendChild(row);});}
function startReview(deckId=null){queue=dueCards(deckId).sort((a,b)=>(a.due||0)-(b.due||0));queueIndex=0;showView("reviewView");showNextCard();}
function showNextCard(){
 revealed=false;currentCard=queue[queueIndex]||null;
 const empty=!currentCard;$("reviewEmpty").classList.toggle("hidden",!empty);$("reviewCardArea").classList.toggle("hidden",empty);
 if(empty){$("reviewProgress").textContent="Session complete";return;}
 $("reviewProgress").textContent=`${queue.length-queueIndex} remaining`;$("reviewDeckName").textContent=currentCard.deckName.toUpperCase();$("cardPosition").textContent=`CARD ${queueIndex+1}`;$("questionText").textContent=currentCard.front;$("answerText").textContent=currentCard.back;$("answerArea").classList.add("hidden");$("ratingArea").classList.add("hidden");$("revealBtn").classList.remove("hidden");
 const estimates=intervalLabels(currentCard);$("againTime").textContent=estimates.again;$("hardTime").textContent=estimates.hard;$("goodTime").textContent=estimates.good;$("easyTime").textContent=estimates.easy;
}
function intervalLabels(c){const n=c.interval||0;return {again:"1m",hard:n<1?"1d":fmtDays(Math.max(1,n*1.2)),good:n<1?"1d":fmtDays(Math.max(1,n*2.5)),easy:n<1?"4d":fmtDays(Math.max(2,n*4))};}
function fmtDays(d){return d>=30?`${Math.round(d/30)}mo`:`${Math.round(d)}d`;}
function reveal(){if(!currentCard)return;revealed=true;$("answerArea").classList.remove("hidden");$("revealBtn").classList.add("hidden");$("ratingArea").classList.remove("hidden");}
function rateCard(rating){
 if(!currentCard)return;const d=deckById(currentCard.deckId),c=d.cards.find(x=>x.id===currentCard.id);if(!c)return;
 const oldInterval=c.interval||0;let days=0;
 if(rating==="again"){c.reps=0;c.lapses=(c.lapses||0)+1;c.interval=0.00694;days=1/144;}
 else if(rating==="hard"){c.reps=(c.reps||0)+1;days=oldInterval<1?1:Math.max(1,oldInterval*1.2);c.interval=days;}
 else if(rating==="good"){c.reps=(c.reps||0)+1;days=oldInterval<1?1:Math.max(1,oldInterval*2.5);c.interval=days;}
 else {c.reps=(c.reps||0)+1;days=oldInterval<1?4:Math.max(2,oldInterval*4);c.interval=days;}
 c.lastReviewed=now();c.due=now()+days*86400000;c.lastRating=rating;
 data.reviews.push({cardId:c.id,deckId:d.id,rating,day:todayKey(),at:now()});save();
 queueIndex++;showNextCard();
}
function openDeckDialog(id=null){editingDeckId=id;const d=id?deckById(id):null;$("deckDialogTitle").textContent=d?"Rename deck":"New deck";$("deckNameInput").value=d?d.name:"";$("deckDialog").showModal();$("deckNameInput").focus();}
function openCardDialog(id=null){editingCardId=id;const d=deckById(currentDeckId);const c=id?d.cards.find(x=>x.id===id):null;$("cardDialogTitle").textContent=c?"Edit flashcard":"Add flashcard";$("frontInput").value=c?.front||"";$("backInput").value=c?.back||"";$("cardDialog").showModal();$("frontInput").focus();}
function closeDialog(id){$(id).close();}
function download(filename,text,type){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
function exportBackup(){download(`recall-backup-${todayKey()}.json`,JSON.stringify(data,null,2),"application/json");toast("Backup exported");}
function importBackup(file){const reader=new FileReader();reader.onload=()=>{try{const x=JSON.parse(reader.result);if(!x||!Array.isArray(x.decks)||!x.decks.every(d=>Array.isArray(d.cards)))throw Error();if(!confirm("This will replace all Recall data on this device. Continue?"))return;data=x;save();renderHome();toast("Backup restored");}catch(e){alert("That file doesn't look like a valid Recall backup.");}};reader.readAsText(file);}
$("addDeckBtn").onclick=()=>openDeckDialog();$("deckForm").onsubmit=e=>{e.preventDefault();const name=$("deckNameInput").value.trim();if(!name)return;if(editingDeckId){deckById(editingDeckId).name=name;}else{data.decks.push({id:uid(),name,cards:[]});}save();closeDialog("deckDialog");renderHome();};
$("addCardBtn").onclick=()=>openCardDialog();$("cardForm").onsubmit=e=>{e.preventDefault();const front=$("frontInput").value.trim(),back=$("backInput").value.trim();if(!front||!back)return;const d=deckById(currentDeckId);if(editingCardId){const c=d.cards.find(x=>x.id===editingCardId);c.front=front;c.back=back;}else{d.cards.push({id:uid(),front,back,due:now(),interval:0,reps:0,lapses:0,created:now()});}save();closeDialog("cardDialog");renderCardList();$("deckSummary").textContent=`${d.cards.length} cards · ${dueCards(currentDeckId).length} due`;toast("Card saved");};
$("startReviewBtn").onclick=()=>startReview();$("studyDeckBtn").onclick=()=>startReview(currentDeckId);$("revealBtn").onclick=reveal;document.querySelectorAll("[data-rating]").forEach(b=>b.onclick=()=>rateCard(b.dataset.rating));
$("deckOptionsBtn").onclick=()=>$("optionsDialog").showModal();$("renameDeckBtn").onclick=()=>{closeDialog("optionsDialog");openDeckDialog(currentDeckId);};$("deleteDeckBtn").onclick=()=>{const d=deckById(currentDeckId);if(confirm(`Delete "${d.name}" and all its cards?`)){data.decks=data.decks.filter(x=>x.id!==currentDeckId);data.reviews=data.reviews.filter(x=>x.deckId!==currentDeckId);save();closeDialog("optionsDialog");showView("homeView");}};
$("settingsBtn").onclick=()=>showView("settingsView");$("exportBtn").onclick=exportBackup;$("importFile").onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value="";};
$("resetBtn").onclick=()=>{if(confirm("Permanently delete all decks and review history on this device?")){data={decks:[],reviews:[]};save();renderHome();toast("All data deleted");}};
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>showView(b.dataset.go));document.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>showView(b.dataset.nav));document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeDialog(b.dataset.close));
renderHome();
