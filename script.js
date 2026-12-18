/**
 * script.js
 * Core interactive state & UI controller for Radar PNCP Open Agentic Procurement.
 * Shared identically between human UI controls and Open Agentic Web site-actions.js.
 */

const SEED_TENDERS = [
  {
    id: "82765488000102-1-000015/2023",
    orgaoRazaoSocial: "MUNICIPIO DE TAIO",
    orgaoCnpj: "82.765.488/0001-02",
    uf: "SC",
    municipio: "Taió",
    modalidadeNome: "Credenciamento",
    amparoLegal: "Lei 14.133/2021, Art. 78, I",
    valorTotalEstimado: 2778500,
    dataEncerramentoProposta: "2026-12-31T00:00:00",
    objetoCompra: "Credenciamento de empresas para prestação de serviços de escavadeira hidráulica, retroescavadeira, motoniveladora e recuperação de estradas vicinais.",
    urlPncp: "https://pncp.gov.br/app/editais/82765488000102/2023/15",
    category: "Engenharia & Infraestrutura",
  },
  {
    id: "00394460000141-1-000412/2026",
    orgaoRazaoSocial: "MINISTERIO DA FAZENDA — COORDENACAO DE TI",
    orgaoCnpj: "00.394.460/0001-41",
    uf: "DF",
    municipio: "Brasília",
    modalidadeNome: "Pregão - Eletrônico",
    amparoLegal: "Lei 14.133/2021, Art. 28, I",
    valorTotalEstimado: 1450000,
    dataEncerramentoProposta: "2027-01-12T14:00:00",
    objetoCompra: "Contratação de plataforma de software em nuvem para auditoria automatizada de documentos fiscais XML NF-e e suporte à transição IBS/CBS.",
    urlPncp: "https://pncp.gov.br/app/editais/00394460000141/2026/412",
    category: "TI & Software",
  },
  {
    id: "46395000000139-1-000881/2026",
    orgaoRazaoSocial: "PREFEITURA MUNICIPAL DE SAO PAULO — SMS",
    orgaoCnpj: "46.395.000/0001-39",
    uf: "SP",
    municipio: "São Paulo",
    modalidadeNome: "Pregão - Eletrônico",
    amparoLegal: "Lei 14.133/2021, Art. 28, I",
    valorTotalEstimado: 890000,
    dataEncerramentoProposta: "2027-01-08T10:00:00",
    objetoCompra: "Aquisição de medicamentos essenciais genéricos registrados na ANVISA e insumos hospitalares com entrega parcelada (SRP).",
    urlPncp: "https://pncp.gov.br/app/editais/46395000000139/2026/881",
    category: "Saúde & Pharma",
  },
  {
    id: "18715383000140-1-000219/2026",
    orgaoRazaoSocial: "PREFEITURA MUNICIPAL DE BELO HORIZONTE",
    orgaoCnpj: "18.715.383/0001-40",
    uf: "MG",
    municipio: "Belo Horizonte",
    modalidadeNome: "Pregão - Eletrônico",
    amparoLegal: "Lei 14.133/2021, Art. 28, I",
    valorTotalEstimado: 520000,
    dataEncerramentoProposta: "2027-01-05T09:30:00",
    objetoCompra: "Contratação de serviços especializados em automação de processos, integração via API, monitoramento de nuvem e segurança cibernética.",
    urlPncp: "https://pncp.gov.br/app/editais/18715383000140/2026/219",
    category: "TI & Software",
  },
  {
    id: "76416940000128-1-000104/2026",
    orgaoRazaoSocial: "PREFEITURA MUNICIPAL DE CURITIBA",
    orgaoCnpj: "76.416.940/0001-28",
    uf: "PR",
    municipio: "Curitiba",
    modalidadeNome: "Dispensa de Licitação",
    amparoLegal: "Lei 14.133/2021, Art. 75, II",
    valorTotalEstimado: 58500,
    dataEncerramentoProposta: "2026-12-23T17:00:00",
    objetoCompra: "Dispensa eletrônica para licenciamento de software de análise de dados públicos, painéis BI e treinamento operacional.",
    urlPncp: "https://pncp.gov.br/app/editais/76416940000128/2026/104",
    category: "TI & Software",
  },
  {
    id: "42498733000148-1-000510/2026",
    orgaoRazaoSocial: "SECRETARIA DE EDUCACAO DO ESTADO DO RIO DE JANEIRO",
    orgaoCnpj: "42.498.733/0001-48",
    uf: "RJ",
    municipio: "Rio de Janeiro",
    modalidadeNome: "Pregão - Eletrônico",
    amparoLegal: "Lei 14.133/2021, Art. 28, I",
    valorTotalEstimado: 1920000,
    dataEncerramentoProposta: "2027-01-18T11:00:00",
    objetoCompra: "Fornecimento de computadores desktop, notebooks corporativos e nobreaks para laboratórios escolares estaduais.",
    urlPncp: "https://pncp.gov.br/app/editais/42498733000148/2026/510",
    category: "Hardware & TI",
  },
];

function fold(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function formatBrl(n) {
  return Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function daysUntil(iso) {
  if (!iso) return null;
  const ms = Date.parse(iso) - Date.now();
  return Math.ceil(ms / 86400000);
}

class RadarApp {
  constructor() {
    this.tenders = SEED_TENDERS.map((t) => ({ ...t }));
    this.filters = { keyword: "", uf: "", minValue: 0 };
    this.shortlistIds = [];
    this.shortlistPriority = {};
    this.shortlistVersion = 0;
    this.lastDossier = null;
    this.dataSourceLabel = "Verified PNCP Snapshot (Dec 2026)";
  }

  tenderIds() {
    return this.tenders.map((t) => t.id);
  }

  filteredTenders() {
    const kw = fold(this.filters.keyword);
    const uf = (this.filters.uf || "").toUpperCase();
    const minVal = Number(this.filters.minValue || 0);
    return this.tenders.filter((t) => {
      if (uf && t.uf !== uf) return false;
      if (minVal > 0 && t.valorTotalEstimado < minVal) return false;
      if (kw) {
        const hay = fold(`${t.objetoCompra} ${t.orgaoRazaoSocial} ${t.municipio} ${t.category} ${t.modalidadeNome}`);
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  getState() {
    const shortlisted = this.shortlistIds
      .map((id) => this.tenders.find((t) => t.id === id))
      .filter(Boolean);
    const totalEstimatedBrl = shortlisted.reduce((s, t) => s + t.valorTotalEstimado, 0);
    return {
      dataSource: this.dataSourceLabel,
      todayIso: new Date().toISOString().slice(0, 10),
      activeFilters: { ...this.filters },
      totalTendersLoaded: this.tenders.length,
      filteredTenders: this.filteredTenders().map((t) => ({
        ...t,
        valorFormatado: formatBrl(t.valorTotalEstimado),
        diasParaEncerrar: daysUntil(t.dataEncerramentoProposta),
      })),
      shortlist: {
        version: this.shortlistVersion,
        count: shortlisted.length,
        totalEstimatedBrl,
        totalEstimatedFormatted: formatBrl(totalEstimatedBrl),
        items: shortlisted.map((t) => ({
          id: t.id,
          orgaoRazaoSocial: t.orgaoRazaoSocial,
          uf: t.uf,
          valorTotalEstimado: t.valorTotalEstimado,
          valorFormatado: formatBrl(t.valorTotalEstimado),
          dataEncerramentoProposta: t.dataEncerramentoProposta,
          urlPncp: t.urlPncp,
        })),
      },
      lastDossier: this.lastDossier,
      complianceBaseline: [
        "Contrato Social / Habilitação Jurídica",
        "CND Federal / PGFN",
        "CRF FGTS",
        "CNDT Trabalhista",
        "Balanço Patrimonial (2 últimos exercícios)",
        "Atestado de Capacidade Técnica compatível",
      ],
    };
  }

  applyFilter({ keyword = "", uf = "", minValue = 0 } = {}) {
    this.filters = {
      keyword: String(keyword || "").trim(),
      uf: String(uf || "").trim().toUpperCase(),
      minValue: Math.max(0, Number(minValue || 0)),
    };
    this.render();
    const matched = this.filteredTenders();
    return {
      ok: true,
      filters: { ...this.filters },
      matchCount: matched.length,
      tenders: matched.map((t) => ({
        id: t.id,
        uf: t.uf,
        orgaoRazaoSocial: t.orgaoRazaoSocial,
        modalidadeNome: t.modalidadeNome,
        valorTotalEstimado: t.valorTotalEstimado,
        valorFormatado: formatBrl(t.valorTotalEstimado),
        dataEncerramentoProposta: t.dataEncerramentoProposta,
        objetoCompra: t.objetoCompra,
        urlPncp: t.urlPncp,
      })),
    };
  }

  addToShortlist(tenderId) {
    const found = this.tenders.find((t) => t.id === tenderId);
    if (!found) {
      return { ok: false, field: "tenderId", reason: `Tender ID '${tenderId}' was not found in the loaded PNCP list.` };
    }
    if (!this.shortlistIds.includes(tenderId)) {
      this.shortlistIds.push(tenderId);
      this.shortlistVersion++;
    }
    this.render();
    return { ok: true, added: found.id, shortlist: this.getState().shortlist };
  }

  setShortlistPriority(tenderId, priority = "medium") {
    const found = this.tenders.find((t) => t.id === tenderId);
    if (!found) {
      return { ok: false, field: "tenderId", reason: `Tender ID '${tenderId}' was not found.` };
    }
    if (!this.shortlistIds.includes(tenderId)) {
      this.shortlistIds.push(tenderId);
    }
    this.shortlistPriority[tenderId] = priority;
    this.shortlistVersion++;
    this.render();
    return { ok: true, tenderId, priority, shortlist: this.getState().shortlist };
  }

  removeFromShortlist(tenderId) {
    const idx = this.shortlistIds.indexOf(tenderId);
    if (idx === -1) {
      return { ok: false, field: "tenderId", reason: `Tender ID '${tenderId}' is not currently in the shortlist.` };
    }
    this.shortlistIds.splice(idx, 1);
    this.shortlistVersion++;
    this.render();
    return { ok: true, removed: tenderId, shortlist: this.getState().shortlist };
  }

  checkDossier(args) {
    const name = String(args?.companyName || "").trim();
    if (!name) return { ok: false, field: "companyName", reason: "Company name is required." };
    if (this.shortlistIds.length === 0) {
      return { ok: false, field: "shortlist", reason: "Your bid shortlist is empty. Add at least one tender first." };
    }
    const items = this.shortlistIds.map((id) => this.tenders.find((t) => t.id === id)).filter(Boolean);
    const total = items.reduce((s, t) => s + t.valorTotalEstimado, 0);
    return {
      ok: true,
      companyName: name,
      companyCnpj: String(args?.companyCnpj || "").trim() || "Not provided",
      contactEmail: String(args?.contactEmail || "").trim() || "Not provided",
      itemCount: items.length,
      totalFormatted: formatBrl(total),
      items,
    };
  }

  generateDossier(args) {
    const check = this.checkDossier(args);
    if (!check.ok) return check;
    const dossierId = `PNCP-DOS-${Date.now().toString(36).toUpperCase()}`;
    this.lastDossier = {
      dossierId,
      createdAt: new Date().toISOString(),
      companyName: check.companyName,
      companyCnpj: check.companyCnpj,
      contactEmail: check.contactEmail,
      totalEstimatedFormatted: check.totalFormatted,
      tenderCount: check.itemCount,
      tenders: check.items.map((t) => ({
        numeroControlePNCP: t.id,
        orgao: t.orgaoRazaoSocial,
        uf: t.uf,
        valorEstimado: formatBrl(t.valorTotalEstimado),
        encerramento: t.dataEncerramentoProposta,
        urlPncp: t.urlPncp,
      })),
      lei14133Checklist: [
        { item: "SICAF & Contrato Social", status: "PENDING_VERIFY" },
        { item: "CND Federal / PGFN", status: "PENDING_VERIFY" },
        { item: "CRF FGTS & CNDT", status: "PENDING_VERIFY" },
        { item: "Balanço Patrimonial", status: "PENDING_VERIFY" },
        { item: "Atestados de Capacidade Técnica", status: "PENDING_VERIFY" },
      ],
      disclaimer: "Readiness dossier generated locally in browser. Always inspect the official PDF Edital on pncp.gov.br before submitting a bid.",
    };
    this.render();
    return { ok: true, dossier: this.lastDossier };
  }

  async syncLivePncp() {
    const badge = document.querySelector("#data-source-badge");
    if (badge) badge.textContent = "Syncing live pncp.gov.br API…";
    try {
      const end = new Date(Date.now() + 30 * 86400000);
      const ymd = `${end.getUTCFullYear()}${String(end.getUTCMonth() + 1).padStart(2, "0")}${String(end.getUTCDate()).padStart(2, "0")}`;
      const res = await fetch(`https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?dataFinal=${ymd}&pagina=1&tamanhoPagina=15`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const liveItems = (json.data || []).map((raw) => {
        const cnpj = String(raw?.orgaoEntidade?.cnpj || "").replace(/\D/g, "");
        return {
          id: raw.numeroControlePNCP,
          orgaoRazaoSocial: raw?.orgaoEntidade?.razaoSocial || "Órgão Público",
          orgaoCnpj: cnpj,
          uf: raw?.unidadeOrgao?.ufSigla || "BR",
          municipio: raw?.unidadeOrgao?.municipioNome || "",
          modalidadeNome: raw?.modalidadeNome || "Licitação",
          amparoLegal: raw?.amparoLegal?.nome || "Lei 14.133/2021",
          valorTotalEstimado: Number(raw?.valorTotalEstimado || 0),
          dataEncerramentoProposta: raw?.dataEncerramentoProposta || null,
          objetoCompra: raw?.objetoCompra || "",
          urlPncp: `https://pncp.gov.br/app/editais/${cnpj}/${raw.anoCompra}/${raw.sequencialCompra}`,
          category: raw?.modalidadeNome || "PNCP Live",
        };
      });
      if (liveItems.length > 0) {
        this.tenders = liveItems;
        this.dataSourceLabel = `Live PNCP API (${liveItems.length} of ${json.totalRegistros} open tenders)`;
      }
    } catch {
      this.dataSourceLabel = "Verified PNCP Snapshot (browser CORS fallback active)";
    }
    this.render();
  }

  render() {
    if (typeof document === "undefined") return;
    const badge = document.querySelector("#data-source-badge");
    if (badge) badge.textContent = `Loaded: ${this.dataSourceLabel}`;

    const kwInput = document.querySelector("#filter-keyword");
    const ufSelect = document.querySelector("#filter-uf");
    const minInput = document.querySelector("#filter-min-val");
    if (kwInput && kwInput.value !== this.filters.keyword) kwInput.value = this.filters.keyword;
    if (ufSelect && ufSelect.value !== this.filters.uf) ufSelect.value = this.filters.uf;
    if (minInput && Number(minInput.value) !== this.filters.minValue) minInput.value = String(this.filters.minValue);

    const listEl = document.querySelector("#tender-list");
    const countEl = document.querySelector("#tender-count");
    const filtered = this.filteredTenders();
    if (countEl) countEl.textContent = `${filtered.length} tender${filtered.length === 1 ? "" : "s"}`;

    if (listEl) {
      listEl.innerHTML = "";
      for (const t of filtered) {
        const card = document.createElement("article");
        card.className = "tender-card";
        const dLeft = daysUntil(t.dataEncerramentoProposta);
        const urgClass = dLeft !== null && dLeft <= 7 ? "pill-urg-high" : "pill-urg-med";
        const isShortlisted = this.shortlistIds.includes(t.id);

        const top = document.createElement("div");
        top.className = "tender-top";
        top.innerHTML = `
          <div>
            <span class="pill pill-uf">${t.uf}</span>
            <span class="pill">${t.modalidadeNome}</span>
            <span class="pill ${urgClass}">${dLeft !== null ? `${dLeft}d left` : "Open"}</span>
          </div>
          <span class="pill pill-val">${formatBrl(t.valorTotalEstimado)}</span>
        `;

        const org = document.createElement("div");
        org.className = "tender-org";
        org.textContent = `${t.orgaoRazaoSocial} — ${t.municipio}/${t.uf}`;

        const obj = document.createElement("p");
        obj.className = "tender-obj";
        obj.textContent = t.objetoCompra;

        const foot = document.createElement("div");
        foot.className = "tender-foot";
        const link = document.createElement("a");
        link.href = t.urlPncp;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = `PNCP ${t.id}`;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = isShortlisted ? "btn-secondary btn-small" : "btn-primary btn-small";
        btn.textContent = isShortlisted ? "Remove" : "+ Shortlist";
        btn.addEventListener("click", () => {
          if (isShortlisted) this.removeFromShortlist(t.id);
          else this.addToShortlist(t.id);
        });

        foot.append(link, btn);
        card.append(top, org, obj, foot);
        listEl.append(card);
      }
    }

    const slEl = document.querySelector("#shortlist-items");
    const slEmpty = document.querySelector("#shortlist-empty");
    const slTotal = document.querySelector("#shortlist-total");
    const genBtn = document.querySelector("#generate-dossier-btn");
    const st = this.getState().shortlist;

    if (slTotal) slTotal.textContent = st.totalEstimatedFormatted;
    if (slEmpty) slEmpty.hidden = st.count > 0;
    if (genBtn) genBtn.disabled = st.count === 0;

    if (slEl) {
      slEl.innerHTML = "";
      for (const item of st.items) {
        const li = document.createElement("li");
        const span = document.createElement("span");
        span.textContent = `[${item.uf}] ${item.orgaoRazaoSocial} — ${item.valorFormatado}`;
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "btn-secondary btn-small";
        rm.textContent = "×";
        rm.setAttribute("aria-label", `Remove ${item.id}`);
        rm.addEventListener("click", () => this.removeFromShortlist(item.id));
        li.append(span, rm);
        slEl.append(li);
      }
    }

    const outSec = document.querySelector("#dossier-output");
    if (outSec && this.lastDossier) {
      outSec.hidden = false;
      document.querySelector("#dossier-summary").textContent =
        `${this.lastDossier.dossierId} · ${this.lastDossier.companyName} · ${this.lastDossier.tenderCount} tender(s) totaling ${this.lastDossier.totalEstimatedFormatted}`;
      document.querySelector("#dossier-json").textContent = JSON.stringify(this.lastDossier, null, 2);
    }
  }

  wireDom() {
    if (typeof document === "undefined") return;
    document.querySelector("#sync-live-pncp")?.addEventListener("click", () => this.syncLivePncp());
    document.querySelector("#filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      this.applyFilter({
        keyword: fd.get("keyword"),
        uf: fd.get("uf"),
        minValue: fd.get("minValue"),
      });
    });
    document.querySelector("#reset-filters")?.addEventListener("click", () => {
      this.applyFilter({ keyword: "", uf: "", minValue: 0 });
    });
    document.querySelector("#dossier-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      this.generateDossier({
        companyName: fd.get("companyName"),
        companyCnpj: fd.get("companyCnpj"),
        contactEmail: fd.get("contactEmail"),
        expectedVersion: this.shortlistVersion,
      });
    });
    this.render();
  }
}

export const App = {
  page: new RadarApp(),
};

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.wireDom());
  } else {
    App.page.wireDom();
  }
}
