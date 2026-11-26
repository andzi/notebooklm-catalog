const SHARDS = [1, 2, 3, 4, 5].map(n => `./data/catalog-${n}.json`);
const state = { all: [], filtered: [], page: 1, pageSize: 24, query: "" };
const $ = (id) => document.getElementById(id);
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const label = (value) => String(value ?? "").replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
const unique = (values) => [...new Set(values.filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
const sourceTypes = (r) => [...new Set((r.sources || []).map(s => s.source_type))];
const sourceCount = (r) => (r.sources || []).length;
const searchable = (r) => normalize(JSON.stringify(r));
function populate(id, values, firstLabel) {
  const el=$(id); const current=el.value;
  el.innerHTML = `<option value="">${firstLabel}</option>` + unique(values).map(v=>`<option value="${escapeHtml(v)}">${escapeHtml(label(v))}</option>`).join("");
  el.value=current;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function accessState(r) {
  if (r.publication_status === "withheld" || r.status === "rejected") return {text:"Withheld", cls:"withheld"};
  if ((r.completeness?.missing_fields || []).includes("direct_access_verification")) return {text:"Access unverified", cls:"unverified"};
  if (r.status === "screened" || r.status === "assessed" || r.status === "approved") return {text:"Access check recorded", cls:"checked"};
  return {text:"Access unknown", cls:"unverified"};
}
function renderStats() {
  const sources=state.all.reduce((n,r)=>n+sourceCount(r),0);
  const categories=new Set(state.all.flatMap(r=>r.categories||[])).size;
  $("stats").innerHTML = [
    [state.all.length.toLocaleString(),"notebooks"],
    [sources.toLocaleString(),"source records"],
    [categories.toLocaleString(),"categories"]
  ].map(([n,t])=>`<div class="stat"><strong>${n}</strong><span>${t}</span></div>`).join("");
}
function applyFilters() {
  const q=normalize($("search-input").value.trim());
  const category=$("category-filter").value, language=$("language-filter").value;
  const status=$("status-filter").value, source=$("source-filter").value;
  const publication=$("publication-filter").value;
  let list=state.all.filter(r=>{
    if(q && !searchable(r).includes(q)) return false;
    if(category && !(r.categories||[]).includes(category)) return false;
    if(language && (r.language||"unknown")!==language) return false;
    if(status && r.status!==status) return false;
    if(source && !sourceTypes(r).includes(source)) return false;
    if(publication && r.publication_status!==publication) return false;
    return true;
  });
  const sort=$("sort-filter").value;
  if(sort==="title") list.sort((a,b)=>a.title.localeCompare(b.title));
  else if(sort==="creator") list.sort((a,b)=>(a.creator||"").localeCompare(b.creator||"")||a.title.localeCompare(b.title));
  else if(sort==="sources-desc") list.sort((a,b)=>sourceCount(b)-sourceCount(a)||a.title.localeCompare(b.title));
  else if(sort==="sources-asc") list.sort((a,b)=>sourceCount(a)-sourceCount(b)||a.title.localeCompare(b.title));
  else if(sort==="verified") list.sort((a,b)=>(b.last_verified||"").localeCompare(a.last_verified||"")||a.title.localeCompare(b.title));
  else if(q) list.sort((a,b)=>score(b,q)-score(a,q)||a.title.localeCompare(b.title));
  else list.sort((a,b)=>a.title.localeCompare(b.title));
  state.filtered=list; state.page=1; render();
}
function score(r,q) {
  const title=normalize(r.title), creator=normalize(r.creator), id=normalize(r.notebook_id);
  return (title===q?100:0)+(title.startsWith(q)?40:0)+(creator.includes(q)?15:0)+(id.includes(q)?8:0)+(normalize((r.keywords||[]).join(" ")).includes(q)?6:0);
}
function renderCard(r) {
  const access=accessState(r);
  const cats=(r.categories||[]).map(c=>`<span class="tag">${escapeHtml(label(c))}</span>`).join("");
  const keywords=(r.keywords||[]).slice(0,6).map(k=>`<span class="tag keyword">${escapeHtml(k)}</span>`).join("");
  const link = r.canonical_url && r.publication_status!=="withheld" && r.status!=="rejected"
    ? `<a class="open-link" href="${escapeHtml(r.canonical_url)}" target="_blank" rel="noreferrer">Open notebook ↗</a>`
    : `<span class="open-link disabled">Notebook link withheld</span>`;
  const quality=r.quality ? "Assessed" : "Not assessed";
  const sources=(r.sources||[]).map(s=>`<li><span class="source-kind">${escapeHtml(label(s.source_type))}</span><a href="${escapeHtml(s.source_url)}" target="_blank" rel="noreferrer">${escapeHtml(s.source_url)}</a><time>${escapeHtml(s.accessed_date||"Date unknown")}</time></li>`).join("");
  const sourceBlock=sources ? `<details class="sources"><summary>Sources and provenance · ${sourceCount(r)}</summary><ul>${sources}</ul></details>` : "";
  const rawMetadata = Object.fromEntries(Object.entries(r).filter(([key]) => key !== "sources"));
  const metadata=`<details class="metadata"><summary>All recorded metadata fields</summary><pre>${escapeHtml(JSON.stringify(rawMetadata,null,2))}</pre></details>`;
  return `<article class="notebook-card">
    <div class="card-top"><span class="status-pill ${escapeHtml(r.status)}">${escapeHtml(label(r.status))}</span><span class="access-pill ${access.cls}">${access.text}</span></div>
    <h3>${escapeHtml(r.title)}</h3>
    <p class="creator">${escapeHtml(r.creator||"Creator not recorded")}</p>
    <p class="description">${escapeHtml(r.description||"No description recorded.")}</p>
    <div class="tags">${cats}${keywords}</div>
    <div class="card-facts"><span>Publication: <b>${escapeHtml(label(r.publication_status))}</b></span><span>Quality: <b>${quality}</b></span></div>
    <div class="card-actions">${link}<span class="source-count">${sourceCount(r)} source(s)</span></div>
    ${sourceBlock}${metadata}
  </article>`;
}
function renderPagination(totalPages) {
  const nav=$("pagination");
  if(totalPages<=1){nav.innerHTML="";return;}
  const start=Math.max(1,state.page-2),end=Math.min(totalPages,start+4);
  let html=`<button data-page="${state.page-1}" ${state.page===1?"disabled":""}>←</button>`;
  for(let p=start;p<=end;p++) html+=`<button data-page="${p}" class="${p===state.page?"active":""}">${p}</button>`;
  html+=`<button data-page="${state.page+1}" ${state.page===totalPages?"disabled":""}>→</button>`;
  nav.innerHTML=html;
  nav.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{state.page=Number(b.dataset.page);render();window.scrollTo({top:$("results-grid").offsetTop-24,behavior:"smooth"});}));
}
function render() {
  const total=state.filtered.length, pages=Math.max(1,Math.ceil(total/state.pageSize));
  state.page=Math.min(state.page,pages);
  const start=(state.page-1)*state.pageSize;
  $("result-count").textContent=`${total.toLocaleString()} result(s) · page ${state.page} of ${pages}`;
  $("results-grid").innerHTML=state.filtered.slice(start,start+state.pageSize).map(renderCard).join("");
  $("empty-state").hidden=total!==0;
  renderPagination(pages);
}
async function init() {
  try {
    const batches=await Promise.all(SHARDS.map(async url=>{const res=await fetch(url);if(!res.ok)throw new Error(`Could not load ${url}: ${res.status}`);return res.json();}));
    state.all=batches.flat();
    renderStats();
    populate("category-filter",state.all.flatMap(r=>r.categories||[]),"All categories");
    populate("language-filter",state.all.map(r=>r.language||"unknown"),"All languages");
    populate("status-filter",state.all.map(r=>r.status),"All statuses");
    populate("source-filter",state.all.flatMap(sourceTypes),"All source types");
    populate("publication-filter",state.all.map(r=>r.publication_status),"All publication states");
    applyFilters();
    ["category-filter","language-filter","status-filter","source-filter","publication-filter","sort-filter"].forEach(id=>$(id).addEventListener("change",applyFilters));
    $("search-input").addEventListener("input",applyFilters);
    $("page-size").addEventListener("change",e=>{state.pageSize=Number(e.target.value);state.page=1;render();});
    $("reset-filters").addEventListener("click",()=>{["category-filter","language-filter","status-filter","source-filter","publication-filter"].forEach(id=>$(id).value="");$("search-input").value="";$("sort-filter").value="relevance";applyFilters();});
    document.addEventListener("keydown",e=>{if(e.key==="/" && !["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();$("search-input").focus();}});
  } catch(error) {
    $("result-count").textContent="Catalogue could not be loaded.";
    $("results-grid").innerHTML=`<div class="error-state">${escapeHtml(error.message)}</div>`;
  }
}
init();
