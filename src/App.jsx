
import React, { useMemo, useState, useEffect } from 'react';
import {
  LayoutDashboard, Package, ShoppingCart, Wallet, Users, Truck,
  UserCog, Store, ChartNoAxesCombined, Settings, Menu, X, Plus,
  Search, Download, AlertTriangle, ArrowUpRight, Receipt
} from 'lucide-react';
import { supabaseReady, supabase } from './lib/supabase';
import Auth, { CompanySetup } from './Auth';

const menu = [
  ['Tableau de bord', LayoutDashboard],
  ['Produits & stocks', Package],
  ['Ventes', ShoppingCart],
  ['Caisse & dépenses', Wallet],
  ['Clients & dettes', Users],
  ['Fournisseurs', Truck],
  ['Commandes', Receipt],
  ['Employés', UserCog],
  ['Boutiques', Store],
  ['Rapports', ChartNoAxesCombined],
  ['Paramètres', Settings]
];

const seed = [
  {id:1,name:'Riz parfumé 25 kg',ref:'ALI-001',cat:'Alimentation',qty:18,cost:15000,price:18500},
  {id:2,name:'Huile végétale 5 L',ref:'ALI-002',cat:'Alimentation',qty:7,cost:5200,price:6500},
  {id:3,name:'Savon de ménage',ref:'HYG-001',cat:'Hygiène',qty:42,cost:500,price:750},
  {id:4,name:'Sucre 1 kg',ref:'ALI-003',cat:'Alimentation',qty:4,cost:700,price:900}
];

const fmt = n => new Intl.NumberFormat('fr-FR').format(Number(n)||0)+' FCFA';

const load = (k,d) => {
  try {
    return JSON.parse(localStorage.getItem('gp-'+k)) ?? d;
  } catch {
    return d;
  }
};

export default function App() {
  const [session, setSession] = useState(null);
  const [entrepriseId, setEntrepriseId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;

    async function checkUser(user) {
      if (!user) {
        if (active) {
          setSession(null);
          setEntrepriseId(null);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('membres_entreprise')
        .select('entreprise_id')
        .eq('user_id', user.id)
        .limit(1);

      if (!active) return;

      if (error) {
        setAuthError(error.message);
        setSession(null);
        setEntrepriseId(null);
      } else {
        setSession({ user });
        setEntrepriseId(data?.[0]?.entreprise_id || null);
        setAuthError('');
      }

      setLoading(false);
    }

    supabase.auth.getSession().then(({data, error}) => {
      if (error) setAuthError(error.message);
      checkUser(data?.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!newSession) {
          setSession(null);
          setEntrepriseId(null);
          setLoading(false);
        } else {
          setSession({ user: newSession.user });
          setLoading(true);
          setTimeout(() => checkUser(newSession.user), 0);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setSession(null);
    setEntrepriseId(null);
  }

  if (!supabaseReady || !supabase) {
    return (
      <div style={{padding:30,fontFamily:'Arial'}}>
        <h1>GESTIONPRO</h1>
        <p>Supabase n'est pas configuré. Vérifiez les paramètres de connexion.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{padding:40,textAlign:'center'}}>
        <h2>GESTIONPRO</h2>
        <p>Chargement de votre espace...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        {authError && <p style={{color:'red',textAlign:'center'}}>{authError}</p>}
        <Auth onAuthenticated={s => {
          setSession(s);
          setLoading(true);
        }} />
      </>
    );
  }

  if (!entrepriseId) {
    return (
      <CompanySetup onCreated={id => {
        setEntrepriseId(id);
      }} />
    );
  }

  return <Dashboard onSignOut={handleSignOut} />;
}

function Dashboard({onSignOut}) {
  const [page,setPage] = useState('Tableau de bord');
  const [drawer,setDrawer] = useState(false);
  const [products,setProducts] = useState(()=>load('products',seed));
  const [sales,setSales] = useState(()=>load('sales',[]));
  const [expenses,setExpenses] = useState(()=>load('expenses',[]));
  const [clients,setClients] = useState(()=>load('clients',[]));
  const [suppliers,setSuppliers] = useState(()=>load('suppliers',[]));
  const [employees,setEmployees] = useState(()=>load('employees',[]));
  const [shops,setShops] = useState(()=>load('shops',[{id:1,name:'Boutique principale',address:'À renseigner'}]));
  const [orders,setOrders] = useState(()=>load('orders',[]));
  const [search,setSearch] = useState('');
  const [modal,setModal] = useState('');
  const [notice,setNotice] = useState('Bienvenue dans GESTIONPRO.');
  const [draft,setDraft] = useState({});

  const persist = (key,setter,data) => {
    setter(data);
    localStorage.setItem('gp-'+key,JSON.stringify(data));
  };

  const low = products.filter(p=>Number(p.qty)<=5).length;
  const stockValue = products.reduce((a,p)=>a+p.qty*p.cost,0);
  const today = new Date().toISOString().slice(0,10);

  const todaySales = sales.filter(s=>s.date===today&&s.status!=='Annulée').reduce((a,s)=>a+s.total,0);
  const todayExpenses = expenses.filter(e=>e.date===today).reduce((a,e)=>a+e.amount,0);
  const debt = sales.reduce((a,s)=>a+Math.max(0,s.total-s.paid),0);

  const filtered = products.filter(p=>
    (p.name+' '+p.ref+' '+p.cat).toLowerCase().includes(search.toLowerCase())
  );

  function add() {
    let d=draft;

    if(modal==='Produit') {
      if(!d.name)return;
      persist('products',setProducts,[...products,{
        id:Date.now(),name:d.name,ref:d.ref||'',cat:d.cat||'Autre',
        qty:+d.qty||0,cost:+d.cost||0,price:+d.price||0
      }]);
    }

    if(modal==='Dépense') {
      if(!d.label||!(+d.amount>0))return;
      persist('expenses',setExpenses,[...expenses,{
        id:Date.now(),label:d.label,amount:+d.amount,
        date:d.date||today,category:d.category||'Autre'
      }]);
    }

    if(modal==='Client') {
      if(!d.name)return;
      persist('clients',setClients,[...clients,{
        id:Date.now(),name:d.name,phone:d.phone||'',email:d.email||''
      }]);
    }

    if(modal==='Fournisseur') {
      if(!d.name)return;
      persist('suppliers',setSuppliers,[...suppliers,{
        id:Date.now(),name:d.name,phone:d.phone||''
      }]);
    }

    if(modal==='Employé') {
      if(!d.name)return;
      persist('employees',setEmployees,[...employees,{
        id:Date.now(),name:d.name,role:d.role||'',salary:+d.salary||0
      }]);
    }

    if(modal==='Boutique') {
      if(!d.name)return;
      persist('shops',setShops,[...shops,{
        id:Date.now(),name:d.name,address:d.address||''
      }]);
    }

    if(modal==='Commande') {
      if(!d.name)return;
      persist('orders',setOrders,[...orders,{
        id:Date.now(),name:d.name,total:+d.total||0,
        status:'À recevoir',date:today
      }]);
    }

    setModal('');
    setDraft({});
    setNotice(modal+' enregistré dans les données locales de démonstration.');
  }

  function newSale() {
    if(!products.length) {
      setNotice('Ajoutez un produit avant de créer une vente.');
      return;
    }

    let p=products[0],qty=1,total=p.price*qty;

    if(p.qty<qty) {
      setNotice('Stock insuffisant.');
      return;
    }

    let s={
      id:Date.now(),
      number:'V-'+Date.now().toString().slice(-6),
      date:today,item:p.name,qty,total,paid:total,status:'Payée'
    };

    persist('sales',setSales,[...sales,s]);
    persist('products',setProducts,products.map(x=>
      x.id===p.id?{...x,qty:x.qty-qty}:x
    ));
    setNotice('Vente de démonstration enregistrée.');
  }

  function exportCSV() {
    let rows=[
      ['Produit','Référence','Catégorie','Stock','Coût','Prix'],
      ...products.map(p=>[p.name,p.ref,p.cat,p.qty,p.cost,p.price])
    ];

    let csv=rows.map(r=>r.map(v=>
      '"'+String(v).replaceAll('"','""')+'"'
    ).join(';')).join('\n');

    let a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    a.download='gestionpro-produits.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const stat=(label,value,sub,Icon)=>(
    <div className="stat">
      <div className="stathead"><span>{label}</span><Icon size={18}/></div>
      <b>{value}</b>
      <small>{sub}</small>
    </div>
  );

  const fields =
    modal==='Produit' ? [
      ['name','Nom du produit','text'],
      ['ref','Référence','text'],
      ['cat','Catégorie','text'],
      ['qty','Quantité initiale','number'],
      ['cost',"Coût d'achat (FCFA)",'number'],
      ['price','Prix de vente (FCFA)','number']
    ] :
    modal==='Dépense' ? [
      ['label','Libellé','text'],
      ['category','Catégorie','text'],
      ['amount','Montant (FCFA)','number'],
      ['date','Date','date']
    ] :
    modal==='Client' ? [
      ['name','Nom du client','text'],
      ['phone','Téléphone','tel'],
      ['email','E-mail','email']
    ] :
    modal==='Fournisseur' ? [
      ['name','Nom du fournisseur','text'],
      ['phone','Téléphone','tel']
    ] :
    modal==='Employé' ? [
      ['name','Nom complet','text'],
      ['role','Fonction','text'],
      ['salary','Salaire mensuel (FCFA)','number']
    ] :
    modal==='Boutique' ? [
      ['name','Nom de la boutique','text'],
      ['address','Adresse','text']
    ] : [
      ['name','Désignation de la commande','text'],
      ['total','Montant estimé (FCFA)','number']
    ];

  return (
    <div className="layout">
      <aside className={'sidebar '+(drawer?'show':'')}>
        <div className="logo">
          <span>G</span>
          <div><b>GESTIONPRO</b><small>Gestion commerciale</small></div>
          <button className="close" onClick={()=>setDrawer(false)}><X/></button>
        </div>

        <div className="shoplabel">ESPACE ENTREPRISE</div>
        <div className="shop">
          🏪 <span><b>Ma boutique</b><small>Compte connecté</small></span>
        </div>

        <div className="shoplabel">MENU PRINCIPAL</div>

        {menu.map(([n,I])=>(
          <button key={n}
            className={'nav '+(page===n?'selected':'')}
            onClick={()=>{setPage(n);setDrawer(false)}}>
            <I size={18}/>{n}
            {n==='Produits & stocks'&&low>0?<em>{low}</em>:null}
          </button>
        ))}

        <div className="sidefoot">
          Espace sécurisé · GESTIONPRO
        </div>
      </aside>

      {drawer&&<button className="veil" onClick={()=>setDrawer(false)}/>}

      <main>
        <header>
          <button className="hamb" onClick={()=>setDrawer(true)}><Menu/></button>
          <div className="breadcrumb">GESTIONPRO　/　<b>{page}</b></div>
          <span className="mode">Compte connecté</span>
          <button className="secondary" onClick={onSignOut}>Déconnexion</button>
        </header>

        <section className="body">
          <div className="heading">
            <div>
              <small className="overline">
                VOTRE ENTREPRISE · {new Date().toLocaleDateString('fr-FR')}
              </small>
              <h1>{page==='Tableau de bord'?'Bonjour, bienvenue 👋':page}</h1>
              <p>Gérez votre activité depuis un seul espace.</p>
            </div>

            <button className="primary" onClick={()=>
              page==='Ventes'?newSale():
              setModal(
                page==='Produits & stocks'?'Produit':
                page==='Caisse & dépenses'?'Dépense':
                page==='Clients & dettes'?'Client':
                page==='Fournisseurs'?'Fournisseur':
                page==='Employés'?'Employé':
                page==='Boutiques'?'Boutique':'Commande'
              )
            }>
              <Plus size={17}/> {page==='Ventes'?'Nouvelle vente':'Ajouter'}
            </button>
          </div>

          <div className="warning">
            <AlertTriangle size={18}/>
            <span>
              <b>Attention : données locales de démonstration.</b>
              L'authentification est activée, mais les opérations commerciales
              ne sont pas encore enregistrées dans la base Supabase.
            </span>
          </div>

          {page==='Tableau de bord' ? (
            <>
              <div className="stats">
                {stat('Ventes du jour',fmt(todaySales),sales.length+' vente(s) enregistrée(s)',ShoppingCart)}
                {stat('Dépenses du jour',fmt(todayExpenses),expenses.length+' dépense(s)',Wallet)}
                {stat('Valeur du stock',fmt(stockValue),products.length+' références',Package)}
                {stat('Créances clients',fmt(debt),'Reste à encaisser',Users)}
              </div>

              <div className="columns">
                <section className="card">
                  <div className="cardtitle">
                    <div>
                      <h2>Produits à surveiller</h2>
                      <p>Les stocks bas nécessitent un réapprovisionnement.</p>
                    </div>
                    <button className="link" onClick={()=>setPage('Produits & stocks')}>Tout voir ↗</button>
                  </div>
                  <Table heads={['PRODUIT','STOCK','PRIX','ÉTAT']}
                    rows={products.slice(0,7).map(p=>[
                      p.name,p.qty,fmt(p.price),p.qty<=5?'Stock faible':'Disponible'
                    ])}/>
                </section>

                <section className="card">
                  <h2>Actions rapides</h2>
                  <p>Les opérations fréquentes de votre commerce.</p>
                  {[
                    ['Nouvelle vente',ShoppingCart,()=>newSale()],
                    ['Ajouter un produit',Package,()=>setModal('Produit')],
                    ['Enregistrer une dépense',Wallet,()=>setModal('Dépense')],
                    ['Ajouter un client',Users,()=>setModal('Client')]
                  ].map(([t,I,fn])=>(
                    <button className="quick" onClick={fn}>
                      <I size={18}/><span>{t}</span><ArrowUpRight size={15}/>
                    </button>
                  ))}
                </section>
              </div>
            </>
          ) :
          page==='Produits & stocks' ? (
            <section className="card">
              <div className="cardtitle">
                <div><h2>Catalogue produits</h2><p>Suivi des quantités, coûts et prix de vente.</p></div>
                <button className="secondary" onClick={exportCSV}><Download size={16}/> Export CSV</button>
              </div>
              <div className="search">
                <Search size={17}/>
                <input placeholder="Rechercher un produit…" value={search} onChange={e=>setSearch(e.target.value)}/>
              </div>
              <Table heads={['PRODUIT','CATÉGORIE','RÉFÉRENCE','STOCK','COÛT','PRIX DE VENTE']}
                rows={filtered.map(p=>[p.name,p.cat,p.ref||'—',p.qty,fmt(p.cost),fmt(p.price)])}/>
            </section>
          ) :
          page==='Ventes' ? (
            <section className="card">
              <div className="cardtitle">
                <div><h2>Historique des ventes</h2><p>Nouvelle vente rapide sur le premier produit disponible.</p></div>
              </div>
              <Table heads={['N° VENTE','DATE','ARTICLE','QTÉ','TOTAL','PAYÉ','STATUT']}
                rows={sales.map(s=>[s.number,s.date,s.item,s.qty,fmt(s.total),fmt(s.paid),s.status])}/>
            </section>
          ) :
          page==='Caisse & dépenses' ? (
            <section className="card">
              <div className="cardtitle">
                <div><h2>Journal des dépenses</h2><p>Enregistrez et consultez les sorties de caisse.</p></div>
              </div>
              <Table heads={['LIBELLÉ','CATÉGORIE','DATE','MONTANT']}
                rows={expenses.map(e=>[e.label,e.category,e.date,fmt(e.amount)])}/>
            </section>
          ) :
          page==='Clients & dettes' ? (
            <section className="card">
              <div className="cardtitle">
                <div><h2>Fichier clients</h2><p>Les soldes clients seront calculés à partir des ventes à crédit et paiements.</p></div>
              </div>
              <Table heads={['CLIENT','TÉLÉPHONE','E-MAIL']}
                rows={clients.map(c=>[c.name,c.phone,c.email])}/>
            </section>
          ) :
          page==='Fournisseurs' ? (
            <Listing title="Fournisseurs" heads={['FOURNISSEUR','TÉLÉPHONE']}
              rows={suppliers.map(x=>[x.name,x.phone])}/>
          ) :
          page==='Employés' ? (
            <Listing title="Personnel" heads={['EMPLOYÉ','FONCTION','SALAIRE']}
              rows={employees.map(x=>[x.name,x.role,fmt(x.salary)])}/>
          ) :
          page==='Boutiques' ? (
            <Listing title="Points de vente" heads={['BOUTIQUE','ADRESSE']}
              rows={shops.map(x=>[x.name,x.address])}/>
          ) :
          page==='Commandes' ? (
            <Listing title="Commandes fournisseurs" heads={['DÉSIGNATION','DATE','MONTANT','STATUT']}
              rows={orders.map(x=>[x.name,x.date,fmt(x.total),x.status])}/>
          ) :
          page==='Rapports' ? (
            <section className="card">
              <h2>Rapports de gestion</h2>
              <p>Indicateurs calculés à partir des données locales de démonstration.</p>
              <div className="reportgrid">
                <div><small>Chiffre d'affaires enregistré</small><b>{fmt(sales.reduce((a,s)=>a+s.total,0))}</b></div>
                <div><small>Dépenses enregistrées</small><b>{fmt(expenses.reduce((a,e)=>a+e.amount,0))}</b></div>
                <div><small>Valeur actuelle du stock</small><b>{fmt(stockValue)}</b></div>
                <div><small>Nombre de clients</small><b>{clients.length}</b></div>
              </div>
            </section>
          ) : (
            <section className="card">
              <h2>Paramètres</h2>
              <p>Configuration entreprise, devise XAF, utilisateurs, rôles et intégrations seront activés progressivement.</p>
              <div className="warning">
                <AlertTriangle size={18}/>
                La mise en production exige des opérations sécurisées et des politiques RLS testées.
              </div>
            </section>
          )}

          <div className="footnote">{notice}</div>
        </section>
      </main>

      {modal&&(
        <div className="modalback" onClick={()=>setModal('')}>
          <form className="modal" onClick={e=>e.stopPropagation()}
            onSubmit={e=>{e.preventDefault();add()}}>
            <div className="modalhead">
              <div><h2>Ajouter : {modal}</h2><p>Complétez les informations ci-dessous.</p></div>
              <button type="button" onClick={()=>setModal('')}><X/></button>
            </div>

            {fields.map(([k,label,type])=>(
              <label key={k}>
                {label}
                <input type={type} value={draft[k]||''}
                  onChange={e=>setDraft({...draft,[k]:e.target.value})}
                  required={k==='name'||k==='label'||k==='amount'}/>
              </label>
            ))}

            <div className="modalactions">
              <button type="button" className="secondary" onClick={()=>setModal('')}>Annuler</button>
              <button className="primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Table({heads,rows}) {
  return (
    <div className="tablewrap">
      <table>
        <thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r,i)=>(
            <tr key={i}>{r.map((v,j)=><td key={j}>{j===0?<b>{v}</b>:v}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {!rows.length&&<div className="empty">Aucune donnée enregistrée pour le moment.</div>}
    </div>
  );
}

function Listing({title,heads,rows}) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <Table heads={heads} rows={rows}/>
    </section>
  );
}
