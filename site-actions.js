/**
 * site-actions.js
 * Registers Radar PNCP's grounded read, write, and irreversible actions
 * with the Open Agentic Web browser runtime.
 */
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_radar_state",
      description:
        "Read currently loaded Brazilian PNCP public tenders, active filters, the visitor's shortlist with its version, latest generated bid dossier, and Lei 14.133/2021 qualification baseline.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    });

    actions.register({
      name: "filter_tenders",
      description:
        "Filter visible PNCP tenders on the page by keyword, Brazilian state (UF), and minimum estimated BRL value. Returns matching tenders.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          keyword: { type: "string", maxLength: 80, description: "Optional search term such as software, nuvem, saude, obra." },
          uf: { type: "string", maxLength: 2, description: "Optional 2-letter Brazilian state code (SP, RJ, MG, SC, PR, RS, DF, BA)." },
          minValue: { type: "number", minimum: 0, description: "Optional minimum estimated tender value in BRL." },
        },
      },
      execute: (args) => App.page.applyFilter(args || {}),
    });

    actions.register({
      name: "add_to_shortlist",
      description:
        "Add a PNCP tender (by exact id from website_get_radar_state) to the visitor's bid shortlist.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["tenderId"],
        properties: {
          tenderId: {
            type: "string",
            enum: App.page.tenderIds(),
            description: "Exact tender id (numeroControlePNCP) from website_get_radar_state.",
          },
        },
      },
      execute: (args) => App.page.addToShortlist(args.tenderId),
    });

    actions.register({
      name: "update_shortlist",
      description: "Assign a bid priority tag (high, medium, or watch) to a tender in the shortlist, adding it if needed.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["tenderId", "priority"],
        properties: {
          tenderId: {
            type: "string",
            enum: App.page.tenderIds(),
            description: "Exact tender id from website_get_radar_state.",
          },
          priority: {
            type: "string",
            enum: ["high", "medium", "watch"],
            description: "Bid pursuit priority for this tender.",
          },
        },
      },
      execute: (args) => App.page.setShortlistPriority(args.tenderId, args.priority),
    });

    actions.register({
      name: "generate_bid_dossier",
      description:
        "Lock and generate an exportable Lei 14.133/2021 Bid Readiness Dossier for all tenders currently in the shortlist. Always call website_get_radar_state in the same turn first to obtain the current shortlist version. The browser will ask the visitor to confirm before running.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["companyName", "expectedVersion"],
        properties: {
          companyName: { type: "string", maxLength: 100, description: "Bidder company name." },
          companyCnpj: { type: "string", maxLength: 20, description: "Optional bidder CNPJ." },
          contactEmail: { type: "string", maxLength: 120, description: "Optional notification email." },
          expectedVersion: { type: "integer", minimum: 0, description: "Current shortlist.version from website_get_radar_state." },
        },
      },
      execute: (args) => App.page.generateDossier(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
