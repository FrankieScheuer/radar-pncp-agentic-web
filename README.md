# Radar PNCP · Open Agentic Public Procurement Intelligence

An Open Agentic Web portal for Brazil's official National Public Procurement Portal (**PNCP — Lei nº 14.133/2021**), built on the Worldwide Agentic Web MVP Specification.

## Features
- **3-Agent Data-Only JSON Network (`pncp_radar.network.json`)**: `procurement_concierge`, `opportunity_analyst`, and `compliance_advisor`.
- **100% Browser Runtime + BYOK (Bring Your Own Key)**: Visitors supply their own LLM API key; the site never sees or stores keys and pays zero LLM inference costs.
- **Grounded Page Actions (`site-actions.js`)**: `get_radar_state`, `filter_tenders`, `add_to_shortlist`, `update_shortlist`, and `generate_bid_dossier` (marked `irreversible` with explicit visitor modal confirmation).
- **Live Official PNCP API Sync**: Connects to `https://pncp.gov.br/api/consulta/v1/contratacoes/proposta` with verified offline fallback.

## License
Application code is MIT-licensed. Included Open Agentic Web reference browser runtime (`runtime/`) is Apache-2.0 licensed (see `runtime/LICENSE.txt`).
