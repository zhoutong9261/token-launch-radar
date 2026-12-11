const CATS=["Anchor BTC", "Basis Trading", "CDP", "CeDeFi", "Chain", "Collateral Markets", "Crypto Card Issuer", "Decentralized BTC", "Derivatives", "Dexs", "Dual-Token Stablecoin", "Farm", "Governance Incentives", "Indexes", "Insurance", "Lending", "Leveraged Farming", "Liquidity Manager", "Onchain Capital Allocator", "Payments", "Prediction Market", "RWA", "Restaking", "Risk Curators", "Stablecoin Wrapper", "Staking Pool", "Yield", "Yield Aggregator"];
const MULTS=[0.127, 0.1739, 0.1761, 0.1866, 0.1947, 0.2046, 0.2572, 0.3129, 0.5195];
const ROWS=[["Steakhouse Financial",23,2753981495,563388495,5,"Base","Ethereum",11,543,4,-2.1935],["Gauntlet",23,1577685462,322750839,5,"Base","Binance",14,543,4,5.645],["Veda",18,1563415482,319831595,5,"Ink","Ethereum",13,632,4,-8.2898],["USDD",2,1055793606,197049978,3,"Tron","Ethereum",3,611,5,-2.8062],["Bittensor dTAO",9,376026255,117655913,7,"Bittensor","",1,56,5,-6.5592],["Nonce Capital",23,513783671,105105938,5,"Ethereum","Optimism",2,45,4,-9.7377],["Upshift",18,499083733,102098737,5,"Ethereum","Stellar",15,710,4,8.3117],["OnRe",21,308882355,79453229,6,"Solana","",1,488,4,0.1082],["OpenTrade",21,241501527,62120985,6,"Avalanche","Ethereum",3,708,4,-1.642],["RockawayX",23,292506628,59838771,5,"Ethereum","Solana",10,233,4,-2.5459],["Plume Vaults",21,211537977,54413517,6,"Ethereum","Plume Mainnet",5,749,4,-3.081],["Symbiotic",5,253923299,51945689,5,"Ethereum","",1,886,4,-12.0318],["R25",21,198206607,50984314,6,"Pharos","Sui",2,199,4,0.2987],["Hyperithm",23,221638535,45341118,5,"Monad","Ethereum",10,543,4,-4.375],["Lightning Network",19,217862346,44568614,5,"Bitcoin","",1,null,4,-10.1445],["K3 Capital",23,207711162,42491963,5,"Monad","Ethereum",9,543,4,-8.9024],["Hive Protocol",4,198776765,40664232,5,"BSquared","",1,925,4,-10.181],["Tori Finance",1,77392441,40202624,8,"Ethereum","",1,143,4,4.6366],["Axis",1,70145354,36438020,8,"Ethereum","",1,86,4,2.3316],["b14g",22,173941404,35583604,5,"Bitcoin","CORE",3,694,4,-28.5327],["Clearstar",23,161773491,33094385,5,"Flare","Base",11,543,4,-10.0936],["Saturn",24,154313682,31568314,5,"Ethereum","Monad",3,219,4,-0.7486],["Lagoon",18,151263522,30944336,5,"Ethereum","Arbitrum",23,691,4,-3.2955],["Valos",21,106328133,27350586,6,"Monad","",1,113,4,0.1453],["Galaxy Curation",23,129994276,26593236,5,"Arc","Ethereum",3,177,4,11.2334],["Lofty",21,101135900,26014998,6,"Algorand","",1,1563,4,0.025],["Ember",21,90012351,23153708,6,"Ethereum","Sui",6,423,4,-5.9593],["Armitage by Wintermute",23,103480212,21169191,5,"Ethereum","",1,178,4,5.7711],["Doppler Finance",3,93316487,19089974,5,"Ripple","Ethereum",2,638,6,-14.4873],["Curvance",15,136345059,17312625,0,"Monad","",1,352,4,0.6775],["Keyrock",23,83070632,16993955,5,"Arc","Ethereum",2,73,4,-0.5971],["Noble",4,83040073,16987704,5,"Noble","",1,null,4,-5.2314],["Drakewell",1,28230939,14664970,8,"Arbitrum","Ethereum",3,43,0,3.2554],["Tydro",15,111314194,14134292,0,"Ink","",1,394,4,-4.8885],["Manta CeDeFi",1,26526263,13779451,8,"Manta","",1,905,0,-0.6679],["infiniFi",26,70716524,13768787,4,"Ethereum","Monad",3,535,6,-3.2771],["Reti Pooling",25,65254391,13349245,5,"Algorand","",1,659,4,-10.6865],["Gami Labs",23,63109489,12910457,5,"Stellar","Ethereum",7,169,4,9.0271],["Yuzu Money",26,57346091,11165511,4,"Plasma","Monad",3,365,4,-9.0455],["Mezo Earn",12,53638061,10972865,5,"Mezo","",1,186,4,-12.2175],["Project X",9,34354598,10749307,7,"Hyperliquid L1","",1,486,0,-2.4436],["Tulipa Capital",23,52404471,10720506,5,"Ethereum","Base",8,543,4,-9.3511],["Firelight",14,51272081,10488851,5,"Flare","",1,340,4,-14.4069],["Re7 Labs",23,46889655,9592327,5,"World Chain","Ethereum",17,543,0,-13.9104],["Vishwa",0,45307916,9268747,5,"Bitcoin","Sui",2,418,0,-10.645],["Shift DeFi",26,47599147,9267742,4,"Ethereum","",1,45,0,4448.4747],["XRPL DEX",9,27708356,8669745,7,"Ripple","",1,842,0,-12.4626],["3F",16,40368186,8258215,5,"Ethereum","",1,173,0,-0.0399],["Makina",18,38711093,7919220,5,"Ethereum","Base",2,374,0,-0.066],["Noon",26,38329220,7462851,4,"Ethereum","Sophon",4,649,0,1.1384],["Anemoy Capital",21,27927845,7183827,6,"Ethereum","Base",3,705,0,-72.7093],["Plasma One",6,31926318,6531242,5,"Plasma","",1,null,0,0.202],["Plasma Saving Vaults",18,31744697,6494088,5,"Plasma","",1,414,0,0.2368],["Current",15,49631964,6302096,0,"Sui","",1,228,0,-7.8161],["BisonFi",9,20001683,6258383,7,"Solana","",1,80,0,-3.095],["Project 0",15,48867055,6204970,0,"Solana","",1,325,0,-9.8516],["Decibel",8,29253135,5984383,5,"Aptos","",1,261,0,0.2216],["BounceBit Prime",1,11443356,5944417,8,"Binance","Ethereum",2,369,0,0.0165],["Origami Finance",16,28834258,5898692,5,"Ethereum","Plasma",3,915,0,-27.5934],["Y10K Capital",23,28339301,5797438,5,"Ethereum","Monad",3,122,0,-2.411],["Flowdesk",23,28044836,5737198,5,"Ethereum","",1,73,0,-27.6485],["Bitlayer YBTC Family",0,27174703,5559193,5,"Bitcoin","Ethereum",2,723,0,-10.4927],["Flux Finance",15,43614505,5538019,0,"Ethereum","",1,1368,0,-0.0568],["CommunityV3",9,17407286,5446615,7,"Ethereum","",1,26,0,18.2229],["Zoo Finance",26,24557589,4781460,4,"Binance","Story",6,642,0,-13.1939],["Agni Finance",9,15126696,4733034,7,"Mantle","",1,1212,0,-4.0995],["Waterline",23,22598710,4623071,5,"Ethereum","",1,72,0,5.0287],["D2 Finance",18,22590871,4621468,5,"Hyperliquid L1","Arbitrum",7,862,0,-3.939],["August Digital",23,22373995,4577101,5,"Monad","Ethereum",2,73,0,77.9812],["XION Finance",4,22019898,4504663,5,"XION","",1,491,0,-3.5701],["Gamma Research",23,21709938,4441253,5,"Monad","",1,72,0,21.2903],["RISEx",8,21553525,4409255,5,"RISE","",1,192,0,-2.5101],["Neutral Trade",18,21380669,4373894,5,"Solana","Robinhood Chain",4,691,0,-4.2692],["Lulo",27,24457058,4253973,1,"Solana","",1,819,0,-4.7863],["Stellar DEX",9,13370320,4183477,7,"Stellar","",1,528,0,-4.1027],["Agua",18,20194381,4131212,5,"Ethereum","Monad",2,103,0,-4.984],["Chain Fusion",7,20121715,4116347,5,"Bitcoin","Ethereum",2,1059,0,-9.4223],["NEMO Trading",23,20088275,4109506,5,"Ethereum","",1,56,0,-0.7307],["FstSwap",9,11751516,3676965,7,"Binance","",1,1516,0,-7.0751],["Sygnum FIUSD Liquidity Fund",21,14194453,3651213,6,"zkSync Era","",1,780,0,0.0759],["Paimon",21,14099539,3626798,6,"Binance","",1,270,0,0.0075],["Katana Pre-Launch",11,17633413,3607309,5,"Ethereum","",1,510,0,-3.1255],["Estate Protocol",21,13945568,3587192,6,"Arbitrum","",1,766,0,null],["RockSolid Network",26,18161180,3536054,4,"Ethereum","",1,374,0,-14.49],["Tessera V",9,11128196,3481933,7,"Solana","",1,77,0,-3.7732],["RIF ON CHAIN",10,16676100,3411469,5,"RSK","",1,1037,0,-9.7195],["Hakutora",23,16194180,3312882,5,"Ethereum","",1,543,0,2.6714],["9Summits",23,16040161,3281374,5,"Ethereum","Avalanche",4,543,0,-7.948],["DeFindex",27,18508985,3219386,1,"Stellar","",1,276,0,-1.637],["NUVA",26,15864571,3088895,4,"Provenance","Ethereum",2,130,0,160.8009],["Syntetika",23,14612979,2989412,5,"Base","",1,87,0,-9.956],["Manifest Trade",9,9084105,2842351,7,"Solana","",1,731,0,73.6522],["T3tris Finance",18,13863510,2836091,5,"Arbitrum","Robinhood Chain",2,142,0,6.7145],["Steer Protocol",17,13740727,2810973,5,"Binance","Katana",45,1264,0,-7.725],["Byreal",9,8878040,2777875,7,"Solana","",1,502,0,-6.9178],["Goose",3,12798539,2618227,5,"Binance","Op_Bnb",4,730,0,0.0103],["Fira",15,19999009,2539405,0,"Ethereum","",1,291,0,11.6361],["GrowiHF",26,12818453,2495804,4,"Hyperliquid L1","Hibachi",2,614,0,0.9833],["Stellar AMM",9,7656553,2395680,7,"Stellar","",1,180,0,-4.4823],["Syntropia",27,13588961,2363615,1,"Ethereum","",1,395,0,-0.0228],["Binaryx Platform",21,8993770,2313451,6,"Polygon","",1,1017,0,0.0032],["Qearn",25,10991952,2248650,5,"Qubic","",1,604,0,-8.5249],["Fluxion Network",9,7128833,2230561,7,"Mantle","",1,315,0,2.0802],["Snuggle",17,10681820,2185205,5,"Robinhood Chain","Base",3,273,0,-2.7551],["Predict Fun",20,10662527,2181258,5,"Binance","Blast",2,795,0,9.4025],["SharpByte Capital",23,10649873,2178670,5,"Monad","Ethereum",3,72,0,-8.0812],["TAU Labs",23,10548591,2157950,5,"Ethereum","Base",4,332,0,-10.0236],["Temple",9,6296885,1970250,7,"Canton","",1,95,0,-5.3161],["Kava Mint",2,10497149,1959155,3,"Kava","",1,null,0,-8.1034],["Abstract",4,9383801,1919666,5,"Ethereum","",1,null,0,-16.0928],["SuperEarn",26,9764948,1901274,4,"Klaytn","",1,319,0,5.3326],["YieldFi",27,10760030,1871561,1,"Ethereum","Base",13,677,0,-3.4931],["Defa By InvoiceMate",21,7188149,1848994,6,"Stellar","ZIGChain",3,262,0,-0.0025],["Set Protocol",13,10110428,1780700,2,"Ethereum","",1,null,0,-12.6978],["Antarctic",8,8365056,1711259,5,"Arbitrum","",1,359,0,-4.5952],["MEV Capital",23,8320641,1702173,5,"Ethereum","Hyperliquid L1",12,543,0,-11.6085],["Pangolins",23,8184353,1674292,5,"Base","Binance",2,71,0,-3.0776],["GoonFi",9,5227088,1635518,7,"Solana","",1,75,0,-2.2019],["SUBFROST",7,7781298,1591838,5,"Bitcoin","Ethereum",2,108,0,-9.3921],["Block Analitica",23,7739360,1583259,5,"Base","Ethereum",4,543,0,-10.154],["BULK",8,7473241,1528819,5,"Solana","",1,159,0,0.4638],["Anthias Labs",23,7340723,1501709,5,"Base","",1,193,0,-9.861],["HertzFlow",8,6937718,1419265,5,"Binance","",1,75,0,0.0088],["Monolith Market",2,7156099,1335592,3,"Ethereum","",1,191,0,162.8578],["StableHodl",26,6358544,1238034,4,"Polygon","Ethereum",4,509,0,0.0056],["DAMM Capital",23,5816640,1189924,5,"Ethereum","Arbitrum",2,65,0,-10.5582],["alphagrowth",23,5798353,1186183,5,"Base","Unichain",5,407,0,-9.0719],["Vena Finance",15,9223143,1171123,0,"Fluent","",1,178,0,0.3217],["Swan DAO",2,6142072,1146337,3,"Ethereum","",1,2,0,null],["BEND",15,9018862,1145184,0,"Berachain","",1,388,0,-4.9551],["Mezzanine",26,5851280,1139267,4,"Ethereum","Solana",2,18,0,18.5975],["Vesu",15,8910633,1131441,0,"Starknet","",1,855,0,-10.4678],["Monarq",23,5132234,1049913,5,"Flare","",1,67,0,-18.5227],["Nucleus",27,5007171,870929,1,"Plume Mainnet","Ethereum",4,703,0,-24.2361],["Granite",15,6183687,785183,0,"Stacks","",1,528,0,-4.2845]];
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const fmt$=v=>v>=1e9?"$"+(v/1e9).toFixed(2)+"B":v>=1e6?"$"+(v/1e6).toFixed(1)+"M":"$"+Math.round(v/1e3)+"K";
const fmtI=v=>"$"+v.toLocaleString("en-US");
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");
const cap=t=>t>=1e9?150:t>=1e8?100:50;
const hold=a=>a==null?30:a<180?60:a<365?45:30;
const ACT={vault:(n,c,h)=>`Deposit $${c} into a ${n} vault on ${h} and keep the shares.`,
supply:(n,c,h)=>`Supply $${c} of USDC to ${n} on ${h} and keep the position open.`,
liq:(n,c,h)=>`Provide $${c} of liquidity to ${n}'s main pool on ${h} and keep the position open.`,
rwa:(n,c,h)=>`Mint $${c} of the protocol's yield-bearing asset on ${h} and hold it.`,
pay:(n,c,h)=>`Route $${c} of payments through ${n} on ${h} and keep the receipts.`,
agent:(n,c,h)=>`Deposit $${c} into ${n} on ${h} and use its agent feature once a week.`,
basis:(n,c,h)=>`Deposit $${c} into ${n}'s basis position on ${h} and keep it open.`,
stake:(n,c,h)=>`Stake $${c} of the chain's staking asset through ${n} and keep the receipt token.`,
stable:(n,c,h)=>`Mint or deposit $${c} of the stable asset through ${n} on ${h}.`,
usdc:(n,c,h)=>`Deposit $${c} of USDC into ${n} on ${h} and keep the position open.`,
cover:(n,c,h)=>`Buy $${c} of cover from ${n} on ${h} and keep the policy.`,
margin:(n,c,h)=>`Deposit $${c} of USDC as margin on ${n} and open one small hedge.`,
predict:(n,c,h)=>`Fund $${c} and place one market position on ${n}.`};
const CAT_ACT={"Risk Curators":"vault","Onchain Capital Allocator":"vault","Liquidity Manager":"vault",
"CDP":"supply","Lending":"supply","Collateral Markets":"supply","Dexs":"liq","Yield":"liq",
"Leveraged Farming":"liq","Yield Aggregator":"liq","Farm":"liq","Indexes":"liq","RWA":"rwa",
"Payments":"pay","Chain":"agent","Basis Trading":"basis","Restaking":"stake","Staking Pool":"stake",
"Stablecoin Wrapper":"stable","Dual-Token Stablecoin":"stable","CeDeFi":"usdc","Governance Incentives":"usdc",
"Anchor BTC":"usdc","Decentralized BTC":"usdc","Crypto Card Issuer":"usdc","Insurance":"cover",
"Derivatives":"margin","Prediction Market":"predict"};
const LIVE_SYM={"Doppler Finance":"XDP","infiniFi":"INFI"};
function steps(r){const n=r.name,c=cap(r.tvl),g=c===150?8:4,h=hold(r.age),ch=r.ch1;
 const a=ACT[CAT_ACT[r.cat]](n,c,ch);
 return["Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline. Cost: under $3 of gas for the first transaction. Time: 5 minutes.",
 a+` Cost: $${c} of capital and about $${g} of gas. Time: 15 minutes to set up.`,
 "Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote. Cost: about $2 of gas a week. Time: 10 minutes a week.",
 `Hold the position for at least ${h} days so the activity is counted in more than one snapshot. Cost: the $${c} stays in the position. Time: ${h} days.`,
 "Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes. Cost: no fee to check, and never pay to claim. Time: 10 minutes.",
 "Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it. Cost: nothing but the log. Time: 5 minutes."];}
const rows=ROWS.map((r,i)=>({i:i+1,name:r[0],cat:CATS[r[1]],tvl:r[2],impl:r[3],mult:MULTS[r[4]],ch1:r[5],ch2:r[6],nch:r[7],age:r[8],flag:r[9],chg:r[10]}));
const total=rows.reduce((s,r)=>s+r.impl,0);
const wl=rows.filter(r=>r.flag&4).length;
const med=(()=>{const m=rows.map(r=>r.mult).sort((a,b)=>a-b);return m[Math.floor(m.length/2)];})();
$("#kpis").innerHTML=
 `<div class="kpi" title="Protocols on the board."><b>${rows.length}</b><span>Protocols</span><i>2026-11-14</i></div>`+
 `<div class="kpi" title="Watchlist slugs on the board, of 40 required."><b>${wl}/40</b><span>Watchlist</span><i>covered</i></div>`+
 `<div class="kpi" title="Sum of implied values: ${fmtI(total)}."><b>${fmt$(total)}</b><span>Implied</span><i>TVL × multiple</i></div>`+
 `<div class="kpi" title="Median category multiple across board rows."><b>${med.toFixed(3)}×</b><span>Median multiple</span><i>category</i></div>`;
(function(){const t=rows.slice(0,10),mx=t[0].impl,W=1120,bw=560,x0=190;
 let s="";t.forEach((r,i)=>{const y=8+i*23,w=Math.max(2,r.impl/mx*bw);
 s+=`<text class="bar-label" x="0" y="${y+12}">${i+1}. ${esc(r.name)}</text><rect x="${x0}" y="${y}" width="${w}" height="15" rx="3" fill="${r.flag&3?"#b45309":"#3e63dd"}"/><text class="bar-val" x="${x0+w+8}" y="${y+12}">${fmt$(r.impl)}</text>`;});
 $("#top10").setAttribute("viewBox",`0 0 ${W} 236`);$("#top10").innerHTML=s;
 $("#top10tot").textContent="Top 10 · "+fmt$(t.reduce((a,r)=>a+r.impl,0));})();
(function(){const m={};rows.forEach(r=>{m[r.cat]=m[r.cat]||{n:0,v:0};m[r.cat].n++;m[r.cat].v+=r.impl;});
 const a=Object.entries(m).map(([k,v])=>({k,...v})).sort((x,y)=>y.v-x.v).slice(0,10),mx=a[0].v;
 $("#cats").innerHTML=a.map(c=>`<div class="catrow"><span title="${esc(c.k)}">${esc(c.k)}</span><div class="track"><div class="fill" style="width:${(c.v/mx*100).toFixed(1)}%"></div></div><span class="num" title="${fmtI(c.v)}">${fmt$(c.v)}</span><span class="cnt">${c.n} row${c.n===1?"":"s"}</span></div>`).join("");
 $("#catchip").textContent=Object.keys(m).length+" categories";})();
const catSel=$("#cat");
catSel.innerHTML=`<option value="">All categories</option>`+[...new Set(rows.map(r=>r.cat))].sort().map(c=>`<option>${esc(c)}</option>`).join("");
let sortK="i",sortD=1,page=1;const PS=25;
const params=new URLSearchParams(location.search);
function flagChip(r){if(r.flag&1)return`<span class="chip warn" title="Watchlist requires this row. Independent qualification doubts it is a pre-token subject.">⚠ CHECK</span>`;
 if(r.flag&2)return`<span class="chip live" title="A token trades since the snapshot (${LIVE_SYM[r.name]||""}). Ranked pre-token in the sealed snapshot.">● LIVE</span>`;return"—";}
function chainTxt(r){return r.ch1+(r.nch>1?", "+r.ch2:"")+(r.nch>2?" +"+(r.nch-2):"");}
function filtered(){const q=$("#q").value.trim().toLowerCase(),c=catSel.value,fl=$("#flagbtn").getAttribute("aria-pressed")==="true";
 return rows.filter(r=>(!q||r.name.toLowerCase().includes(q)||r.cat.toLowerCase().includes(q))&&(!c||r.cat===c)&&(!fl||(r.flag&3)));}
function render(){let f=filtered();
 const k={i:r=>r.i,name:r=>r.name,cat:r=>r.cat,tvl:r=>r.tvl,impl:r=>r.impl,mult:r=>r.mult,chg:r=>r.chg==null?-1e9:r.chg,chains:r=>r.nch,flag:r=>r.flag&3}[sortK];
 f=f.slice().sort((a,b)=>{const x=k(a),y=k(b);return(x<y?-1:x>y?1:0)*sortD;});
 const pages=Math.max(1,Math.ceil(f.length/PS));page=Math.min(page,pages);
 const slice=f.slice((page-1)*PS,page*PS);
 $("#rows").innerHTML=slice.length?slice.map(r=>`<tr data-i="${r.i}"><td><span class="rk">${r.i}</span></td><td class="name">${esc(r.name)}<span class="share"><i style="width:${(r.impl/rows[0].impl*100).toFixed(1)}%"></i></span></td><td>${esc(r.cat)}</td><td class="num" title="${fmtI(r.tvl)}">${fmt$(r.tvl)}</td><td class="num" title="${fmtI(r.impl)}">${fmt$(r.impl)}</td><td class="num">${r.mult.toFixed(4)}×</td><td class="num ${r.chg==null?"":r.chg<0?"down":"up"}">${r.chg==null?"—":(r.chg>0?"+":"")+r.chg.toFixed(1)+"%"}</td><td>${esc(chainTxt(r))}</td><td>${flagChip(r)}</td></tr>`).join(""):`<tr><td colspan="9"><div class="empty">No rows match</div></td></tr>`;
 $("#count").textContent=f.length+" of "+rows.length+" rows";
 $("#pageinfo").textContent="Page "+page+" / "+pages;
 $("#prev").disabled=page<=1;$("#next").disabled=page>=pages;
 $$("th").forEach(th=>th.classList.toggle("sorted",th.dataset.k===sortK));}
$$("th").forEach(th=>th.onclick=()=>{if(sortK===th.dataset.k)sortD*=-1;else{sortK=th.dataset.k;sortD=1;}page=1;render();});
$("#q").oninput=()=>{page=1;render();};catSel.onchange=()=>{page=1;render();};
$("#flagbtn").onclick=e=>{const b=e.currentTarget;b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")==="true"?"false":"true");page=1;render();};
$("#prev").onclick=()=>{page--;render();};$("#next").onclick=()=>{page++;render();};
$("#rows").onclick=e=>{const tr=e.target.closest("tr[data-i]");if(tr)openDetail(+tr.dataset.i);};
function openDetail(i){const r=rows[i-1];if(!r)return;
 const fb=r.flag&1?`<div class="flagbox warn">⚠ CHECK — watchlist requires this row · qualification doubtful</div>`:r.flag&2?`<div class="flagbox live">● TOKEN LIVE — ${LIVE_SYM[r.name]||""} trades since the snapshot · ranked pre-token in the sealed snapshot</div>`:"";
 $("#dhead").innerHTML=`<h2>#${r.i} · ${esc(r.name)}</h2><div class="meta">${esc(r.cat)} · ${esc(chainTxt(r))}${r.nch>2?" · "+r.nch+" chains":""}${r.flag&4?" · Watchlist":""}</div>`;
 $("#dbody").innerHTML=fb+`<div class="dgrid">
 <div title="Implied value: TVL × ${r.mult.toFixed(4)}"><b>${fmt$(r.impl)}</b><span>Implied</span></div>
 <div title="Snapshot TVL: ${fmtI(r.tvl)}"><b>${fmt$(r.tvl)}</b><span>TVL</span></div>
 <div title="Category multiple used."><b>${r.mult.toFixed(4)}×</b><span>Multiple</span></div>
 <div title="7-day TVL change in the snapshot."><b>${r.chg==null?"—":(r.chg>0?"+":"")+r.chg.toFixed(1)+"%"}</b><span>7d</span></div></div>`;
 $("#steps").innerHTML=steps(r).map(s=>{const p=s.split(" Cost: ");const t=p[1]?p[1].split(" Time: "):[];
 return`<li><b>${esc(p[0])}</b><div class="ct">${t[0]?`<span>Cost: ${esc(t[0])}</span>`:""}${t[1]?`<span>Time: ${esc(t[1])}</span>`:""}</div></li>`;}).join("");
 $("#detail").hidden=false;}
$("#close").onclick=()=>{$("#detail").hidden=true;};
$("#detail").addEventListener("click",e=>{if(e.target.id==="detail")$("#detail").hidden=true;});
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("#detail").hidden=true;});
if(params.get("q")){$("#q").value=params.get("q");}
if(params.get("cat")){catSel.value=params.get("cat");}
if(params.get("flagged")==="1"){$("#flagbtn").setAttribute("aria-pressed","true");}
render();
if(params.get("detail")){openDetail(+params.get("detail"));}
