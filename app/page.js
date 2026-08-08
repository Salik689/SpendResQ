"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const frequencies = [["daily", "Daily"], ["weekly", "Weekly"], ["fortnightly", "Fortnightly"], ["monthly", "Monthly"], ["quarterly", "Every 3 months"], ["yearly", "Yearly"]];
const blankForm = { type: "expense", title: "", description: "", amount: "", startDate: "2026-08-01", frequency: "monthly", endDate: "", breakdown: "" };
const blankTransaction = { type: "expense", title: "", description: "", amount: "", date: "2026-08-08", breakdown: "" };
const chartMonths = ["Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];

const seedProjects = [
  {
    id: "carresq", name: "CarResQ",
    items: [
      { id: 1, title: "Rent", description: "Flat rent", amount: 750, type: "expense", startDate: "2026-08-01", frequency: "monthly", active: true },
      { id: 2, title: "CarResQ income", description: "Freelance retainer", amount: 500, type: "income", startDate: "2026-08-01", frequency: "monthly", active: true },
      { id: 3, title: "Insurance", description: "Car insurance", amount: 85, type: "expense", startDate: "2026-08-15", frequency: "monthly", active: true },
    ],
    transactions: [
      { id: "t1", title: "Initial project deposit", description: "Client payment", amount: 1200, type: "income", date: "2026-08-04" },
      { id: "t2", title: "Website hosting", description: "One-off annual renewal", amount: 144, type: "expense", date: "2026-08-06" },
    ],
    cashFlow: [[1300, 610], [1560, 690], [1420, 730], [2050, 950], [1650, 760], [1820, 680], [1700, 820], [2160, 990], [1940, 880], [2390, 1050], [2280, 940], [2500, 1080]],
  },
  { id: "home", name: "Home improvements", items: [], transactions: [], cashFlow: [[0, 240], [0, 440], [0, 620], [0, 380], [0, 750], [0, 530], [0, 920], [0, 610], [0, 480], [0, 890], [0, 540], [0, 720]] },
  { id: "freelance", name: "Freelance work", items: [], transactions: [], cashFlow: [[800, 110], [1200, 210], [950, 160], [1700, 300], [1300, 240], [1500, 290], [1900, 330], [1400, 200], [2200, 410], [1800, 350], [2400, 490], [2000, 380]] },
];

const money = (value) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
const niceDate = (date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));
const humanFrequency = (frequency) => frequencies.find(([key]) => key === frequency)?.[1] || frequency;

function nextOccurrence(item) {
  const date = new Date(`${item.startDate}T12:00:00`);
  const now = new Date("2026-08-09T12:00:00");
  const steps = { daily: 1, weekly: 7, fortnightly: 14 };
  while (date < now) {
    if (steps[item.frequency]) date.setDate(date.getDate() + steps[item.frequency]);
    else if (item.frequency === "monthly") date.setMonth(date.getMonth() + 1);
    else if (item.frequency === "quarterly") date.setMonth(date.getMonth() + 3);
    else date.setFullYear(date.getFullYear() + 1);
  }
  return date.toISOString().slice(0, 10);
}

function createProject(name) {
  return { id: `project-${Date.now()}`, name, items: [], transactions: [], cashFlow: chartMonths.map(() => [0, 0]) };
}

export default function Home() {
  const [projects, setProjects] = useState(seedProjects);
  const [selectedProjectId, setSelectedProjectId] = useState(seedProjects[0].id);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [form, setForm] = useState(blankForm);
  const [transactionForm, setTransactionForm] = useState(blankTransaction);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [filter, setFilter] = useState("all");
  const [activeSection, setActiveSection] = useState("transactions");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedProjects = JSON.parse(window.localStorage.getItem("spendresq-projects"));
        const savedProjectId = window.localStorage.getItem("spendresq-selected-project");
        if (Array.isArray(savedProjects) && savedProjects.length) {
          setProjects(savedProjects);
          if (savedProjects.some((project) => project.id === savedProjectId)) setSelectedProjectId(savedProjectId);
        }
      } catch {
        // Keep the starter projects if saved browser data is unavailable or malformed.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) || projects[0];
  const items = selectedProject.items;
  const transactions = selectedProject.transactions;
  const persist = (nextProjects, nextId = selectedProjectId) => {
    setProjects(nextProjects);
    setSelectedProjectId(nextId);
    window.localStorage.setItem("spendresq-projects", JSON.stringify(nextProjects));
    window.localStorage.setItem("spendresq-selected-project", nextId);
  };
  const updateSelectedProject = (updater) => persist(projects.map((project) => project.id === selectedProject.id ? updater(project) : project));
  const activeItems = useMemo(() => items.filter((item) => filter === "all" || (filter === "active" ? item.active : !item.active)), [items, filter]);
  const monthlyIncome = items.filter((item) => item.type === "income" && item.active && item.frequency === "monthly").reduce((sum, item) => sum + Number(item.amount), 0);
  const monthlyOutgoings = items.filter((item) => item.type === "expense" && item.active && item.frequency === "monthly").reduce((sum, item) => sum + Number(item.amount), 0);
  const chartData = useMemo(() => selectedProject.cashFlow.map(([income, expense], index) => {
    const month = `202${index < 4 ? 5 : 6}-${String(index < 4 ? index + 9 : index - 3).padStart(2, "0")}`;
    const additions = transactions.filter((transaction) => transaction.date.startsWith(month));
    return additions.reduce((total, transaction) => ({ ...total, [transaction.type]: total[transaction.type] + Number(transaction.amount) }), { income, expense });
  }), [selectedProject, transactions]);
  const chartMax = Math.max(...chartData.flatMap(({ income, expense }) => [income, expense]), 1);

  function openCreate() { setForm(blankForm); setEditingId(null); setShowModal(true); }
  function submitRecurring(event) {
    event.preventDefault();
    const payload = { ...form, amount: Number(form.amount), id: editingId || Date.now(), active: editingId ? items.find((item) => item.id === editingId).active : true };
    updateSelectedProject((project) => ({ ...project, items: editingId ? project.items.map((item) => item.id === editingId ? payload : item) : [...project.items, payload] }));
    setShowModal(false);
  }
  function submitTransaction(event) {
    event.preventDefault();
    updateSelectedProject((project) => ({ ...project, transactions: [{ ...transactionForm, amount: Number(transactionForm.amount), id: `t${Date.now()}` }, ...project.transactions] }));
    setTransactionForm(blankTransaction); setShowTransactionModal(false);
  }
  function addProject(event) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) return;
    const project = createProject(name);
    persist([...projects, project], project.id);
    setProjectName(""); setShowProjectModal(false); setProjectMenuOpen(false);
  }
  function selectProject(id) { setSelectedProjectId(id); window.localStorage.setItem("spendresq-selected-project", id); setProjectMenuOpen(false); setFilter("all"); }
  function deleteProject(id) {
    if (projects.length === 1 || !window.confirm("Delete this project and all of its transactions?")) return;
    const nextProjects = projects.filter((project) => project.id !== id);
    persist(nextProjects, id === selectedProjectId ? nextProjects[0].id : selectedProjectId);
    setProjectMenuOpen(false);
  }
  function goTo(section) { setActiveSection(section); document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" }); }

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">S</span><span>SpendResQ</span></div>
      <div className="project-picker">
        <button className="project-switcher" onClick={() => setProjectMenuOpen((open) => !open)} aria-expanded={projectMenuOpen}><span className="mini-logo">{selectedProject.name[0]}</span><div><small>Current project</small><strong>{selectedProject.name}</strong></div><span className="chevron">⌄</span></button>
        {projectMenuOpen && <div className="project-menu"><div className="project-menu-label">Projects</div>{projects.map((project) => <div className="project-option" key={project.id}><button className={selectedProject.id === project.id ? "current" : ""} onClick={() => selectProject(project.id)}><span>{project.name[0]}</span>{project.name}</button>{projects.length > 1 && <button className="project-delete" aria-label={`Delete ${project.name}`} onClick={() => deleteProject(project.id)}>×</button>}</div>)}<button className="new-project-button" onClick={() => { setProjectMenuOpen(false); setShowProjectModal(true); }}>+ New project</button></div>}
      </div>
      <nav><button className={activeSection === "overview" ? "selected" : ""} onClick={() => goTo("overview")}><span>▦</span> Overview</button><button className={activeSection === "transactions" ? "selected" : ""} onClick={() => goTo("transactions")}><span>↕</span> Transactions <b>{transactions.length}</b></button><button className={activeSection === "recurring" ? "selected" : ""} onClick={() => goTo("recurring")}><span>↻</span> Recurring <b>{items.filter((item) => item.active).length}</b></button><button className={activeSection === "reports" ? "selected" : ""} onClick={() => goTo("reports")}><span>◔</span> Reports</button></nav>
      <div className="sidebar-bottom"><Link href="/settings"><span>⚙</span> Settings</Link><div className="profile"><div className="avatar">SA</div><div><strong>Salik Ahmed</strong><small>Personal account</small></div><span>⋮</span></div></div>
    </aside>
    <section className="content" id="transactions">
      <header><div><p className="eyebrow">{selectedProject.name.toUpperCase()} / TRANSACTIONS</p><h1>Project finances</h1><p className="subtitle">Add one-off income and expenses, or set up a repeating payment.</p></div><div className="header-actions"><button className="secondary-button" onClick={openCreate}>↻ Add recurring</button><button className="primary-button" onClick={() => setShowTransactionModal(true)}><span>＋</span> Add transaction</button></div></header>
      <section className="summary-grid" id="overview"><article><p>Monthly income</p><h2 className="income">{money(monthlyIncome)}</h2><span className="stat-note">from recurring items</span></article><article><p>Monthly expenses</p><h2>{money(monthlyOutgoings)}</h2><span className="stat-note">from recurring items</span></article><article><p>Monthly net</p><h2 className={monthlyIncome - monthlyOutgoings >= 0 ? "income" : "expense"}>{money(monthlyIncome - monthlyOutgoings)}</h2><span className="stat-note">after regular payments</span></article></section>
      <section className="chart-card" id="reports"><div className="card-header"><div><h2>Cash flow</h2><p>Monthly income and expenses over the last 12 months.</p></div><div className="chart-key"><span><i className="income-key"></i>Income</span><span><i className="expense-key"></i>Expenses</span></div></div><div className="bar-chart" role="img" aria-label="Twelve month income and expense chart">{chartData.map(({ income, expense }, index) => <div className="bar-month" key={chartMonths[index]}><div className="bar-values"><i className="income-bar" style={{ height: `${Math.max((income / chartMax) * 100, income ? 2 : 0)}%` }} title={`Income ${money(income)}`}></i><i className="expense-bar" style={{ height: `${Math.max((expense / chartMax) * 100, expense ? 2 : 0)}%` }} title={`Expenses ${money(expense)}`}></i></div><span>{chartMonths[index]}</span></div>)}</div></section>
      <section className="transactions-card"><div className="card-header"><div><h2>Recent transactions</h2><p>One-off income and expenses for this project.</p></div><button className="text-button" onClick={() => setShowTransactionModal(true)}>+ Add transaction</button></div><div className="transaction-list">{transactions.map((transaction) => <article className="transaction-row" key={transaction.id}><div className={`item-icon ${transaction.type}`}>{transaction.type === "income" ? "↓" : "↑"}</div><div className="transaction-info"><h3>{transaction.title}</h3><p>{transaction.description || "One-off transaction"} · {niceDate(transaction.date)}</p></div><strong className={transaction.type === "income" ? "income" : "expense"}>{transaction.type === "income" ? "+" : "−"}{money(transaction.amount)}</strong></article>)}{!transactions.length && <div className="empty-state">No one-off transactions yet.</div>}</div></section>
      <section className="recurring-card" id="recurring"><div className="card-header"><div><h2>Recurring</h2><p>Regular payments and income for this project.</p></div><div className="filter-pills"><button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All <span>{items.length}</span></button><button className={filter === "active" ? "active" : ""} onClick={() => setFilter("active")}>Active</button><button className={filter === "paused" ? "active" : ""} onClick={() => setFilter("paused")}>Paused</button></div></div><div className="table-head"><span>ITEM</span><span>FREQUENCY</span><span>NEXT OCCURRENCE</span><span>STATUS</span><span></span></div><div className="items-list">{activeItems.map((item) => <article className="recurring-row" key={item.id}><div className="item-info"><div className={`item-icon ${item.type}`}>{item.type === "income" ? "↓" : "↑"}</div><div><h3>{item.title}</h3><p>{item.description || (item.type === "income" ? "Regular income" : "Regular expense")} · Starts {niceDate(item.startDate)}</p></div></div><div className="frequency"><strong>{money(item.amount)}</strong><span> / {humanFrequency(item.frequency).toLowerCase().replace("every ", "")}</span></div><div className="occurrence"><strong>{item.active ? niceDate(nextOccurrence(item)) : "—"}</strong><span>{item.active ? "next payment" : "no payments while paused"}</span></div><div><button className={`status ${item.active ? "status-active" : "status-paused"}`} onClick={() => updateSelectedProject((project) => ({ ...project, items: project.items.map((entry) => entry.id === item.id ? { ...entry, active: !entry.active } : entry) }))}><i></i>{item.active ? "Active" : "Paused"}</button></div><div className="row-actions"><button onClick={() => { setForm({ ...item, amount: String(item.amount) }); setEditingId(item.id); setShowModal(true); }}>Edit</button><button onClick={() => updateSelectedProject((project) => ({ ...project, items: project.items.filter((entry) => entry.id !== item.id) }))} aria-label={`Delete ${item.title}`}>⌫</button></div></article>)}{!activeItems.length && <div className="empty-state">No recurring transactions in this view.</div>}</div></section>
      <p className="footnote"><span>✦</span> Payments are created automatically on their due date and appear in your normal transaction history.</p>
    </section>
    {showProjectModal && <div className="modal-backdrop" onMouseDown={() => setShowProjectModal(false)}><section className="modal small-modal" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setShowProjectModal(false)}>×</button><p className="eyebrow">NEW PROJECT</p><h2>Create a project</h2><p className="modal-copy">Projects keep their transactions, recurring payments, and cash flow separate.</p><form onSubmit={addProject}><label>Project name<input autoFocus required value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="e.g. Kitchen renovation" /></label><div className="modal-actions"><button type="button" className="cancel" onClick={() => setShowProjectModal(false)}>Cancel</button><button type="submit" className="primary-button">Create project</button></div></form></section></div>}
    {showModal && <div className="modal-backdrop" onMouseDown={() => setShowModal(false)}><section className="modal" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setShowModal(false)}>×</button><p className="eyebrow">{editingId ? "EDIT" : "NEW"} RECURRING TRANSACTION</p><h2>{editingId ? "Edit recurring payment" : "Add recurring payment"}</h2><p className="modal-copy">Create a payment once and we’ll add it to your transaction history whenever it’s due.</p><form onSubmit={submitRecurring}><div className="type-toggle"><button type="button" className={form.type === "expense" ? "chosen expense" : ""} onClick={() => setForm({ ...form, type: "expense" })}>↑ Expense</button><button type="button" className={form.type === "income" ? "chosen income" : ""} onClick={() => setForm({ ...form, type: "income" })}>↓ Income</button></div><label>Title<input required name="title" value={form.title} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })} /></label><label>Description <em>optional</em><input name="description" value={form.description} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })} /></label><div className="form-grid"><label>Amount<input required min="0.01" step="0.01" type="number" name="amount" value={form.amount} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })} /></label><label>Frequency<select name="frequency" value={form.frequency} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })}>{frequencies.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label>Start date<input required type="date" name="startDate" value={form.startDate} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })} /></label><label>End date <em>optional</em><input type="date" name="endDate" value={form.endDate} onChange={(event) => setForm({ ...form, [event.target.name]: event.target.value })} /></label></div><div className="modal-actions"><button type="button" className="cancel" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="primary-button">{editingId ? "Save changes" : "Add recurring"}</button></div></form></section></div>}
    {showTransactionModal && <div className="modal-backdrop" onMouseDown={() => setShowTransactionModal(false)}><section className="modal small-modal" onMouseDown={(event) => event.stopPropagation()}><button className="close" onClick={() => setShowTransactionModal(false)}>×</button><p className="eyebrow">NEW ONE-OFF TRANSACTION</p><h2>Add transaction</h2><p className="modal-copy">Record a single payment or income for this project.</p><form onSubmit={submitTransaction}><div className="type-toggle"><button type="button" className={transactionForm.type === "expense" ? "chosen expense" : ""} onClick={() => setTransactionForm({ ...transactionForm, type: "expense" })}>↑ Expense</button><button type="button" className={transactionForm.type === "income" ? "chosen income" : ""} onClick={() => setTransactionForm({ ...transactionForm, type: "income" })}>↓ Income</button></div><label>Title<input required name="title" value={transactionForm.title} onChange={(event) => setTransactionForm({ ...transactionForm, [event.target.name]: event.target.value })} /></label><label>Description <em>optional</em><input name="description" value={transactionForm.description} onChange={(event) => setTransactionForm({ ...transactionForm, [event.target.name]: event.target.value })} /></label><div className="form-grid"><label>Amount<input required min="0.01" step="0.01" type="number" name="amount" value={transactionForm.amount} onChange={(event) => setTransactionForm({ ...transactionForm, [event.target.name]: event.target.value })} /></label><label>Date<input required type="date" name="date" value={transactionForm.date} onChange={(event) => setTransactionForm({ ...transactionForm, [event.target.name]: event.target.value })} /></label></div><div className="modal-actions"><button type="button" className="cancel" onClick={() => setShowTransactionModal(false)}>Cancel</button><button type="submit" className="primary-button">Add transaction</button></div></form></section></div>}
  </main>;
}
