// ---------- Mock backend (stands in for a REST API + database; persists in localStorage) ----------
const API = {
  products: [
    {id:1,name:'Halo Sapphire Ring',cat:'Rings',metal:'18k gold',price:48500,tag:'Bestseller',tone:'#dfe6fa',gem:'#4b7bd6'},
    {id:2,name:'Solitaire Diamond Ring',cat:'Rings',metal:'Platinum',price:112000,tag:'',tone:'#eef0f6',gem:'#bfe3ff'},
    {id:3,name:'Emerald Drop Earrings',cat:'Earrings',metal:'18k gold',price:36800,tag:'New',tone:'#dcefe4',gem:'#1f9d6b'},
    {id:4,name:'Pearl Studs',cat:'Earrings',metal:'Rose gold',price:12400,tag:'',tone:'#f6e8e4',gem:'#fff6ee'},
    {id:5,name:'Gold Chain Necklace',cat:'Necklaces',metal:'22k gold',price:27900,tag:'',tone:'#f6edd6',gem:'#c8a45c'},
    {id:6,name:'Ruby Pendant',cat:'Necklaces',metal:'18k gold',price:41200,tag:'New',tone:'#f7dfe3',gem:'#c0233f'},
    {id:7,name:'Tennis Bracelet',cat:'Bracelets',metal:'White gold',price:89900,tag:'Bestseller',tone:'#eaeef5',gem:'#d9ecff'},
    {id:8,name:'Twisted Gold Bangle',cat:'Bracelets',metal:'22k gold',price:33500,tag:'',tone:'#f6edd6',gem:'#c8a45c'}
  ],
  load(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}},
  save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},
  async getProducts(){return new Promise(r=>setTimeout(()=>r(this.products),250))},
  async placeOrder(order){const o=this.load('orders',[]);o.push({...order,id:'AUR'+Date.now().toString().slice(-6)});this.save('orders',o);return o.at(-1)}
};

// ---------- State ----------
let products=[], cart=API.load('cart',[]), wish=API.load('wish',[]), cat='All';
const $=s=>document.querySelector(s);
const inr=n=>'₹'+n.toLocaleString('en-IN');

// Each product is drawn as an inline SVG so no image files are needed
const icon=p=>{
  const g=`<defs><linearGradient id="m${p.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dca0"/><stop offset="1" stop-color="#9b7a35"/></linearGradient></defs>`;
  const gem=`<polygon points="50,12 66,28 50,50 34,28" fill="${p.gem}" stroke="#fff" stroke-opacity=".6"/>`;
  const shapes={
    Rings:`<circle cx="50" cy="64" r="26" fill="none" stroke="url(#m${p.id})" stroke-width="8"/>${gem}`,
    Earrings:`<circle cx="50" cy="20" r="4" fill="url(#m${p.id})"/><path d="M50 24v16" stroke="url(#m${p.id})" stroke-width="3"/><circle cx="50" cy="58" r="18" fill="${p.gem}" stroke="url(#m${p.id})" stroke-width="4"/>`,
    Necklaces:`<path d="M12 20Q50 100 88 20" fill="none" stroke="url(#m${p.id})" stroke-width="4"/><polygon points="50,62 60,76 50,92 40,76" fill="${p.gem}" stroke="url(#m${p.id})" stroke-width="2"/>`,
    Bracelets:`<ellipse cx="50" cy="52" rx="34" ry="22" fill="none" stroke="url(#m${p.id})" stroke-width="9"/><circle cx="50" cy="30" r="5" fill="${p.gem}"/><circle cx="30" cy="38" r="4" fill="${p.gem}"/><circle cx="70" cy="38" r="4" fill="${p.gem}"/>`
  };
  return `<svg viewBox="0 0 100 100">${g}${shapes[p.cat]}</svg>`;
};

// ---------- Render ----------
function renderFilters(){
  const cats=['All',...new Set(products.map(p=>p.cat))];
  $('#filters').innerHTML=cats.map(c=>`<button class="chip ${c===cat?'on':''}" data-c="${c}">${c}</button>`).join('');
}
function renderGrid(){
  const q=$('#search').value.trim().toLowerCase(), s=$('#sort').value;
  let list=products.filter(p=>(cat==='All'||p.cat===cat)&&(p.name+p.metal+p.cat).toLowerCase().includes(q));
  if(s==='low')list.sort((a,b)=>a.price-b.price); if(s==='high')list.sort((a,b)=>b.price-a.price);
  $('#grid').innerHTML=list.length?list.map(p=>`
    <article class="card">
      <div class="thumb" style="background:${p.tone}">
        ${p.tag?`<span class="badge">${p.tag}</span>`:''}
        <button class="heart ${wish.includes(p.id)?'on':''}" data-w="${p.id}" aria-label="Save to wishlist">${wish.includes(p.id)?'♥':'♡'}</button>
        ${icon(p)}
      </div>
      <div class="info"><h3>${p.name}</h3><span class="meta">${p.metal}</span>
        <div class="buy"><span class="price">${inr(p.price)}</span><button class="add" data-a="${p.id}">Add to bag</button></div>
      </div>
    </article>`).join(''):`<p class="empty">Nothing matches that search. Try a different word or choose All.</p>`;
}
function renderCart(){
  const n=cart.reduce((a,i)=>a+i.qty,0);
  $('#cartCount').textContent=n; $('#wishCount').textContent=wish.length;
  $('#total').textContent=inr(cart.reduce((a,i)=>a+i.qty*products.find(p=>p.id===i.id).price,0));
  $('#cartItems').innerHTML=cart.length?cart.map(i=>{const p=products.find(x=>x.id===i.id);return `
    <div class="item"><div class="mini" style="background:${p.tone}">${icon(p)}</div>
      <div><strong>${p.name}</strong><div class="qty"><button data-q="${p.id}" data-d="-1" aria-label="Decrease">−</button>${i.qty}<button data-q="${p.id}" data-d="1" aria-label="Increase">+</button></div></div>
      <div style="text-align:right">${inr(p.price*i.qty)}<br><button class="rm" data-r="${p.id}">Remove</button></div></div>`}).join('')
    :`<p class="empty">Your bag is empty. Add a piece from the collection.</p>`;
  API.save('cart',cart); API.save('wish',wish);
}

// ---------- Helpers ----------
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2200)}
function drawer(open){$('#drawer').classList.toggle('open',open);$('#overlay').classList.toggle('show',open)}

// ---------- Events ----------
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t)return;
  if(t.dataset.c){cat=t.dataset.c;renderFilters();renderGrid()}
  if(t.dataset.a){const id=+t.dataset.a,i=cart.find(x=>x.id===id);i?i.qty++:cart.push({id,qty:1});renderCart();toast('Added to your bag')}
  if(t.dataset.w){const id=+t.dataset.w;wish=wish.includes(id)?wish.filter(x=>x!==id):[...wish,id];renderCart();renderGrid()}
  if(t.dataset.q){const i=cart.find(x=>x.id===+t.dataset.q);i.qty+=+t.dataset.d;if(i.qty<1)cart=cart.filter(x=>x!==i);renderCart()}
  if(t.dataset.r){cart=cart.filter(x=>x.id!==+t.dataset.r);renderCart()}
});
$('#cartBtn').onclick=()=>drawer(true);
$('#closeCart').onclick=$('#overlay').onclick=()=>drawer(false);
$('#wishBtn').onclick=()=>toast(wish.length?`${wish.length} saved piece${wish.length>1?'s':''}`:'Tap the heart on a piece to save it');
$('#search').oninput=$('#sort').onchange=renderGrid;
$('#checkoutBtn').onclick=()=>{cart.length?($('#modal').classList.add('show')):toast('Add a piece to your bag first')};
$('#cancelCheckout').onclick=()=>$('#modal').classList.remove('show');
$('#checkoutForm').onsubmit=async e=>{
  e.preventDefault();
  const total=cart.reduce((a,i)=>a+i.qty*products.find(p=>p.id===i.id).price,0);
  const o=await API.placeOrder({items:cart,total,customer:Object.fromEntries(new FormData(e.target))});
  cart=[];e.target.reset();renderCart();$('#modal').classList.remove('show');drawer(false);toast(`Order ${o.id} placed. Confirmation sent.`);
};
$('#news').onsubmit=e=>{e.preventDefault();e.target.reset();toast('You are on the list')};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){drawer(false);$('#modal').classList.remove('show')}});

// ---------- Init ----------
(async()=>{
  $('#grid').innerHTML='<p class="empty">Loading the collection…</p>';
  products=await API.getProducts();
  renderFilters();renderGrid();renderCart();
})();