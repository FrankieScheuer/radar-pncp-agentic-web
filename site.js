/**
 * site.js
 * Boots the Open Agentic Web Apache-2.0 reference browser runtime inside #agent-app
 * and provides explicit visitor confirmation dialogs for irreversible dossier exports.
 */
import { App } from "./script.js";
import { ChatFollow } from "./chat-follow.js";

export class AssistantMount {
  static GREETING =
    "I can search open Brazilian PNCP public tenders, score opportunity fit, list Lei 14.133/2021 qualification requirements, manage your shortlist, and generate an exportable bid readiness dossier.";

  static DIALOGS = {
    generate_bid_dossier: {
      title: "Generate Bid Readiness Dossier?",
      sentence:
        "This will lock your current shortlist into a downloadable Bid Readiness Dossier in your browser. No official government bid is submitted.",
      confirm: "Generate bid dossier",
      decline: "Keep editing shortlist",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      ChatFollow.start(document.querySelector("#agent-app"));
      const needsKey =
        !booted.engine.mockLLM &&
        !booted.engine.publisherFundedLLM &&
        (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      if (status) {
        status.textContent = needsKey
          ? "Assistant ready — add your BYOK LLM key under AI Model Settings below."
          : "Assistant connected to Radar PNCP.";
      }
      if (!needsKey) {
        const first = document.querySelector("#ns-msgs .ns-msg.bot");
        if (first) first.textContent = AssistantMount.GREETING;
      }
      return booted.engine;
    } catch (err) {
      if (status) {
        status.textContent = "The assistant could not load. You can still use the Radar PNCP page directly.";
      }
      console.error("Assistant startup failed", err);
      return null;
    }
  }

  static async review(items) {
    const pageOrigin = new URL(document.URL).origin;
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const check = App.page.checkDossier(items[0].arguments);
      if (!check.ok) throw new Error(check.reason);
      const cfg = AssistantMount.DIALOGS[items[0].action];
      const details = {
        Company: check.companyName,
        CNPJ: check.companyCnpj,
        "Shortlisted Tenders": `${check.itemCount} tender(s)`,
        "Combined Estimated Value": check.totalFormatted,
      };
      return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "assistant-review";
        const h2 = document.createElement("h2");
        h2.textContent = cfg.title;
        h2.tabIndex = -1;
        const p = document.createElement("p");
        p.textContent = cfg.sentence;
        const dl = document.createElement("dl");
        for (const [k, v] of Object.entries(details)) {
          const dt = document.createElement("dt");
          dt.textContent = k;
          const dd = document.createElement("dd");
          dd.textContent = String(v);
          dl.append(dt, dd);
        }
        const okBtn = document.createElement("button");
        okBtn.className = "btn-primary";
        okBtn.textContent = cfg.confirm;
        okBtn.addEventListener("click", () => dialog.close("confirm"));
        const noBtn = document.createElement("button");
        noBtn.className = "assistant-decline";
        noBtn.textContent = cfg.decline;
        noBtn.addEventListener("click", () => dialog.close("decline"));
        dialog.addEventListener("close", () => {
          const ok = dialog.returnValue === "confirm";
          dialog.remove();
          resolve(ok);
        });
        dialog.append(h2, p, dl, okBtn, noBtn);
        document.body.append(dialog);
        dialog.showModal();
      });
    }
    return AssistantMount.defaultReview(items);
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
