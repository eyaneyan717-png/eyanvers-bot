# Katalog Skill Resmi Hermes

Salinan resmi per 2026-12-30. Sumber: <https://hermesagent.com/docs/reference/skills-catalog>, <https://hermesagent.com/docs/reference/optional-skills-catalog>, <https://hermesagent.com/docs/user-guide/features/skills>

- **43 skill bundled** — sudah ikut setiap instalasi, panggil `/<nama>`.
- **142 skill opsional** — `hermes skills install official/<kategori>[/<sub>]/<nama>`.
- Setiap id opsional di tabel ini **sudah diuji ke Hermes 0.19.0 sungguhan**
  (`hermes skills inspect`, 2026-12-10): 142/142 dikenali sebagai sumber *official*.

⚠️ **Jangan pakai id pendek.** `official/mlops/axolotl` memang diterima Hermes,
tapi yang terpasang skill komunitas ClawHub bernama mirip (terbukti saat uji).
Selalu pakai id lengkap di tabel dan cek dulu dengan `hermes skills inspect <id>`.

---

## 1. Skill bundled (sudah ada, tidak perlu dipasang)

### apple (4)
| Skill | Keterangan | Panggil |
|---|---|---|
| `apple-notes` | Manage Apple Notes via memo CLI: create, search, edit. | `/apple-notes` |
| `apple-reminders` | Apple Reminders via remindctl: add, list, complete. | `/apple-reminders` |
| `findmy` | Track Apple devices/AirTags via FindMy.app on macOS. | `/findmy` |
| `imessage` | Send and receive iMessages/SMS via the imsg CLI on macOS. | `/imessage` |

### autonomous-ai-agents (4)
| Skill | Keterangan | Panggil |
|---|---|---|
| `claude-code` | Delegate coding to Claude Code CLI (features, PRs). | `/claude-code` |
| `codex` | Delegate coding to OpenAI Codex CLI (features, PRs). | `/codex` |
| `computer-use` | Drive desktop apps using screenshots and UI controls. | `/computer-use` |
| `hermes-agent` | Change how you or this app behave; set up and extend Hermes. | `/hermes-agent` |

### creative (9)
| Skill | Keterangan | Panggil |
|---|---|---|
| `architecture-diagram` | Dark-themed SVG architecture/cloud/infra diagrams as HTML. | `/architecture-diagram` |
| `ascii-video` | ASCII video: convert video/audio to colored ASCII MP4/GIF. | `/ascii-video` |
| `baoyu-infographic` | Infographics: 21 layouts x 21 styles. | `/baoyu-infographic` |
| `claude-design` | Design one-off HTML artifacts (landing, deck, prototype). | `/claude-design` |
| `humanizer` | Humanize text: strip AI-isms and add real voice. | `/humanizer` |
| `manim-video` | Manim CE animations: 3Blue1Brown math/algo videos. | `/manim-video` |
| `p5js` | p5.js sketches: gen art, shaders, interactive, 3D. | `/p5js` |
| `popular-web-designs` | 54 real design systems (Stripe, Linear, Vercel) as HTML/CSS. | `/popular-web-designs` |
| `songwriting-and-ai-music` | Songwriting craft and Suno AI music prompts. | `/songwriting-and-ai-music` |

### devops (1)
| Skill | Keterangan | Panggil |
|---|---|---|
| `sdlc-review` | Review Kanban handoffs and route verified outcomes. | `/sdlc-review` |

### email (2)
| Skill | Keterangan | Panggil |
|---|---|---|
| `email-inbox-triage` | Triage an inbox: prioritize threads, draft replies safely. | `/email-inbox-triage` |
| `himalaya` | Himalaya CLI: IMAP/SMTP email from terminal. | `/himalaya` |

### media (1)
| Skill | Keterangan | Panggil |
|---|---|---|
| `youtube-content` | YouTube transcripts to summaries, threads, blogs. | `/youtube-content` |

### note-taking (1)
| Skill | Keterangan | Panggil |
|---|---|---|
| `obsidian` | Read, search, create, and edit notes in the Obsidian vault. | `/obsidian` |

### productivity (8)
| Skill | Keterangan | Panggil |
|---|---|---|
| `document-to-action-items` | Extract cited obligations, deadlines, tasks from documents. | `/document-to-action-items` |
| `maps` | Geocode, POIs, routes, timezones via OpenStreetMap/OSRM. | `/maps` |
| `meeting-action-items` | Turn meeting notes into cited decisions, owners, tickets. | `/meeting-action-items` |
| `microsoft-office` | Create, read, and edit Word, PowerPoint, and Excel files. | `/microsoft-office` |
| `pdf` | PDF files: create, read, merge, fill, OCR, edit text. | `/pdf` |
| `product-price-monitor` | Watch product, flight, or listing prices; alert on target. | `/product-price-monitor` |
| `teams-meeting-pipeline` | Teams meeting summaries, job replay, Graph subscriptions. | `/teams-meeting-pipeline` |
| `weekly-review-planning` | Weekly reset: commitments, stalled work, next-week plan. | `/weekly-review-planning` |

### research (3)
| Skill | Keterangan | Panggil |
|---|---|---|
| `arxiv` | Search arXiv papers by keyword, author, category, or ID. | `/arxiv` |
| `competitor-news-monitor` | Watch named companies for material news; cited digests. | `/competitor-news-monitor` |
| `grounded-citations` | Ground answers and documents in cited, verifiable sources. | `/grounded-citations` |

### social-media (1)
| Skill | Keterangan | Panggil |
|---|---|---|
| `xurl` | X/Twitter via xurl CLI: raw post search, posting, DM, media. | `/xurl` |

### software-development (8)
| Skill | Keterangan | Panggil |
|---|---|---|
| `codebase-inspection` | Inspect codebases w/ pygount: LOC, languages, ratios. | `/codebase-inspection` |
| `dogfood` | Exploratory QA of web apps: find bugs, evidence, reports. | `/dogfood` |
| `github` | GitHub via gh CLI: PRs, issues, reviews, repos, auth. | `/github` |
| `requesting-code-review` | Pre-commit review: security scan, quality gates, auto-fix. | `/requesting-code-review` |
| `simplify-code` | Parallel 4-agent cleanup of recent code changes. | `/simplify-code` |
| `spike` | Throwaway experiments to validate an idea before build. | `/spike` |
| `systematic-debugging` | 4-phase root cause debugging: understand bugs before fixing. | `/systematic-debugging` |
| `test-driven-development` | TDD: enforce RED-GREEN-REFACTOR, tests before code. | `/test-driven-development` |

### web (1)
| Skill | Keterangan | Panggil |
|---|---|---|
| `blocked-page-recovery` | Use when a fetch fails: 403/429, paywall, WAF, bot wall. | `/blocked-page-recovery` |

---

## 2. Skill opsional (pasang sendiri)

### autonomous-ai-agents (7)
| Skill | Keterangan | Perintah |
|---|---|---|
| `agent-merge-conflict-arbiter` | Neutral arbiter for merge conflicts between two agents. | `hermes skills install official/autonomous-ai-agents/agent-merge-conflict-arbiter` |
| `antigravity-cli` | Operate the Antigravity CLI (agy): plugins, auth, sandbox. | `hermes skills install official/autonomous-ai-agents/antigravity-cli` |
| `blackbox` | Delegate coding tasks to the Blackbox AI multi-model CLI. | `hermes skills install official/autonomous-ai-agents/blackbox` |
| `dynamic-workflow` | Plan-in-code fan-outs, adversarial verification, waves. | `hermes skills install official/autonomous-ai-agents/dynamic-workflow` |
| `grok` | Delegate coding to xAI Grok Build CLI (features, PRs). | `hermes skills install official/autonomous-ai-agents/grok` |
| `opencode` | Delegate coding to OpenCode CLI (features, PR review). | `hermes skills install official/autonomous-ai-agents/opencode` |
| `openhands` | Delegate coding to OpenHands CLI (model-agnostic, LiteLLM). | `hermes skills install official/autonomous-ai-agents/openhands` |

### blockchain (3)
| Skill | Keterangan | Perintah |
|---|---|---|
| `evm` | Read-only EVM client: wallets, tokens, gas across 8 chains. | `hermes skills install official/blockchain/evm` |
| `hyperliquid` | Hyperliquid market data, account history, trade review. | `hermes skills install official/blockchain/hyperliquid` |
| `solana` | Query Solana wallets, tokens, txs, and NFTs in USD. | `hermes skills install official/blockchain/solana` |

### communication (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `one-three-one-rule` | 1-3-1 decision briefs: problem, three options, one pick. | `hermes skills install official/communication/one-three-one-rule` |

### creative (31)
| Skill | Keterangan | Perintah |
|---|---|---|
| `ai-presenter-video` | Make a verified AI presenter video from script + image. | `hermes skills install official/creative/ai-presenter-video` |
| `anatomy` | Explain an idea as an interactive isometric machine figure. | `hermes skills install official/creative/anatomy` |
| `archify` | Validated interactive HTML diagrams, upstream-maintained. | `hermes skills install official/creative/archify` |
| `ascii-art` | ASCII art: pyfiglet, cowsay, boxes, image-to-ascii. | `hermes skills install official/creative/ascii-art` |
| `auteur` | Design and build cinematic, award-level web pages. | `hermes skills install official/creative/auteur` |
| `baoyu-article-illustrator` | Article illustrations: type x style x palette consistency. | `hermes skills install official/creative/baoyu-article-illustrator` |
| `baoyu-comic` | Knowledge comics: educational, biography, tutorial. | `hermes skills install official/creative/baoyu-comic` |
| `brag` | Project launch video via Hyperframes, upstream-maintained. | `hermes skills install official/creative/brag` |
| `brag-slim` | Launch video from a project or URL, upstream-maintained. | `hermes skills install official/creative/brag-slim` |
| `comfyui` | Generate images, video, and audio via diffusion workflows. | `hermes skills install official/creative/comfyui` |
| `concept-diagrams` | Generate flat, minimal educational SVG visuals as HTML. | `hermes skills install official/creative/concept-diagrams` |
| `creative-ideation` | Generate ideas via named methods from creative practice. | `hermes skills install official/creative/creative-ideation` |
| `design-md` | Author/validate/export Google's DESIGN.md token spec files. | `hermes skills install official/creative/design-md` |
| `draw-your-font` | Turn a handwriting photo into an installable TTF font. | `hermes skills install official/creative/draw-your-font` |
| `dream-loop` | Build stunning 3D scenes via a concept-art fidelity loop. | `hermes skills install official/creative/dream-loop` |
| `excalidraw` | Hand-drawn Excalidraw JSON diagrams (arch, flow, seq). | `hermes skills install official/creative/excalidraw` |
| `heartmula` | HeartMuLa: Suno-like song generation from lyrics + tags. | `hermes skills install official/creative/heartmula` |
| `hyperframes` | Render MP4/WebM videos from HTML compositions. | `hermes skills install official/creative/hyperframes` |
| `impeccable` | Frontend design guidance, upstream-maintained. | `hermes skills install official/creative/impeccable` |
| `ip-as-logo` | Design minimal cute IP mascot marks readable at 32px. | `hermes skills install official/creative/ip-as-logo` |
| `kanban-video-orchestrator` | Plan and run multi-agent video production pipelines. | `hermes skills install official/creative/kanban-video-orchestrator` |
| `meme-generation` | Create meme PNGs from templates with Pillow text overlay. | `hermes skills install official/creative/meme-generation` |
| `mono-color` | Generate one- or two-ink editorial print poster images. | `hermes skills install official/creative/mono-color` |
| `pixel-art` | Pixel art w/ era palettes (NES, Game Boy, PICO-8). | `hermes skills install official/creative/pixel-art` |
| `pretext` | Build creative browser demos with DOM-free text layout. | `hermes skills install official/creative/pretext` |
| `simple-english` | Rewrite text to ASD-STE100 Simplified Technical English. | `hermes skills install official/creative/simple-english` |
| `sketch` | Throwaway HTML mockups: 2-3 design variants to compare. | `hermes skills install official/creative/sketch` |
| `social-media-content-calendar` | Plan multi-platform social campaigns: briefs to posting. | `hermes skills install official/creative/social-media-content-calendar` |
| `system-atlas` | Build explorable isometric architecture atlases as HTML. | `hermes skills install official/creative/system-atlas` |
| `tldraw-offline` | Drive and script tldraw offline canvases with an agent. | `hermes skills install official/creative/tldraw-offline` |
| `unreal-mcp` | Automate Unreal Engine editor scenes, actors, and renders. | `hermes skills install official/creative/unreal-mcp` |

### data-science (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `jupyter-notebook` | Iterative Python via live Jupyter kernel (hamelnb). | `hermes skills install official/data-science/jupyter-notebook` |

### devops (7)
| Skill | Keterangan | Perintah |
|---|---|---|
| `actual-setup` | Set up Actual Computer (actual.inc) inference in Hermes. | `hermes skills install official/devops/actual-setup` |
| `docker-management` | Manage Docker containers, images, volumes, and Compose. | `hermes skills install official/devops/docker-management` |
| `hermes-s6-container-supervision` | Modify or debug s6 services in the Hermes Docker image. | `hermes skills install official/devops/hermes-s6-container-supervision` |
| `inference-sh-cli` | Run 150+ AI apps (image, video, LLM) via inference.sh CLI. | `hermes skills install official/devops/inference-sh-cli` |
| `pinggy-tunnel` | Zero-install localhost tunnels over SSH via Pinggy. | `hermes skills install official/devops/pinggy-tunnel` |
| `setup-wizard-generator` | Generate a bash wizard guiding a human through manual setup. | `hermes skills install official/devops/setup-wizard-generator` |
| `watchers` | Poll RSS, JSON APIs, and GitHub with watermark dedup. | `hermes skills install official/devops/watchers` |

### dogfood (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `adversarial-ux-test` | Roleplay a hostile user to find and triage UX pain points. | `hermes skills install official/dogfood/adversarial-ux-test` |

### email (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `agentmail` | Use when an agent needs AgentMail CLI email inboxes. | `hermes skills install official/email/agentmail` |

### finance (9)
| Skill | Keterangan | Perintah |
|---|---|---|
| `3-statement-model` | Build integrated IS/BS/CF financial workbooks in Excel. | `hermes skills install official/finance/3-statement-model` |
| `comps-analysis` | Build comparable-company valuation workbooks in Excel. | `hermes skills install official/finance/comps-analysis` |
| `dcf-model` | Build discounted cash flow valuation workbooks in Excel. | `hermes skills install official/finance/dcf-model` |
| `excel-author` | Build auditable financial workbooks headless via openpyxl. | `hermes skills install official/finance/excel-author` |
| `lbo-model` | Build leveraged buyout workbooks with IRR/MOIC in Excel. | `hermes skills install official/finance/lbo-model` |
| `merger-model` | Build M&A accretion/dilution workbooks in Excel. | `hermes skills install official/finance/merger-model` |
| `polymarket` | Query Polymarket: markets, prices, orderbooks, history. | `hermes skills install official/finance/polymarket` |
| `pptx-author` | Build PowerPoint decks headless with python-pptx. | `hermes skills install official/finance/pptx-author` |
| `stocks` | Stock quotes, history, search, compare, crypto via Yahoo. | `hermes skills install official/finance/stocks` |

### gaming (2)
| Skill | Keterangan | Perintah |
|---|---|---|
| `minecraft-modpack-server` | Host modded Minecraft servers (CurseForge, Modrinth). | `hermes skills install official/gaming/minecraft-modpack-server` |
| `pokemon-player` | Play Pokemon via headless emulator + RAM reads. | `hermes skills install official/gaming/pokemon-player` |

### health (2)
| Skill | Keterangan | Perintah |
|---|---|---|
| `fitness-nutrition` | Workout planning, macros, and body metrics via wger/USDA. | `hermes skills install official/health/fitness-nutrition` |
| `neuroskill-bci` | Use live BCI cognitive and mood state from NeuroSkill. | `hermes skills install official/health/neuroskill-bci` |

### mcp (3)
| Skill | Keterangan | Perintah |
|---|---|---|
| `fastmcp` | Build, test, and deploy Python MCP servers. | `hermes skills install official/mcp/fastmcp` |
| `mcp-oauth-remote-gateway` | Manual OAuth for remote MCP servers on headless gateways. | `hermes skills install official/mcp/mcp-oauth-remote-gateway` |
| `mcporter` | List, auth, and call MCP servers/tools from the terminal. | `hermes skills install official/mcp/mcporter` |

### media (2)
| Skill | Keterangan | Perintah |
|---|---|---|
| `gif-search` | Search/download GIFs from Tenor via curl + jq. | `hermes skills install official/media/gif-search` |
| `songsee` | Audio spectrograms/features (mel, chroma, MFCC) via CLI. | `hermes skills install official/media/songsee` |

### mlops (23)
| Skill | Keterangan | Perintah |
|---|---|---|
| `accelerate` | Run PyTorch training across GPUs with minimal changes. | `hermes skills install official/mlops/accelerate` |
| `chroma` | Embedding database for RAG and semantic search. | `hermes skills install official/mlops/chroma` |
| `evaluating-llms-harness` <sub>`evaluation`</sub> | lm-eval-harness: benchmark LLMs (MMLU, GSM8K, etc.). | `hermes skills install official/mlops/evaluation/evaluating-llms-harness` |
| `faiss` | Fast vector similarity search at billion scale. | `hermes skills install official/mlops/faiss` |
| `flash-attention` | Speed up long-sequence transformer training and inference. | `hermes skills install official/mlops/flash-attention` |
| `llama-cpp` <sub>`inference`</sub> | llama.cpp local GGUF inference + HF Hub model discovery. | `hermes skills install official/mlops/inference/llama-cpp` |
| `serving-llms-vllm` <sub>`inference`</sub> | vLLM: high-throughput LLM serving, OpenAI API, quantization. | `hermes skills install official/mlops/inference/serving-llms-vllm` |
| `lambda-labs` | On-demand GPU cloud instances for ML training. | `hermes skills install official/mlops/lambda-labs` |
| `modal` | Serverless GPU cloud for ML jobs and model APIs. | `hermes skills install official/mlops/modal` |
| `segment-anything-model` <sub>`models`</sub> | SAM: zero-shot image segmentation via points, boxes, masks. | `hermes skills install official/mlops/models/segment-anything-model` |
| | ⚠️ Uji 2026-12-10: `inspect` OK tapi `install` GAGAL upstream ("Could not fetch from any source") padahal berkasnya ada di repo. Cadangan: salin manual (lihat pasang_cadangan). | |
| `nemo-curator` | Curate LLM training data: dedupe, filter, PII redaction. | `hermes skills install official/mlops/nemo-curator` |
| `obliteratus` | OBLITERATUS: abliterate LLM refusals (diff-in-means). | `hermes skills install official/mlops/obliteratus` |
| `peft` | Fine-tune large LLMs with LoRA on limited GPU memory. | `hermes skills install official/mlops/peft` |
| `pytorch-fsdp` | Fully sharded data-parallel training for large models. | `hermes skills install official/mlops/pytorch-fsdp` |
| `pytorch-lightning` | Clean training loops with built-in distributed support. | `hermes skills install official/mlops/pytorch-lightning` |
| `dspy` <sub>`research`</sub> | DSPy: declarative LM programs, auto-optimize prompts, RAG. | `hermes skills install official/mlops/research/dspy` |
| `saelens` | Train sparse autoencoders to interpret model features. | `hermes skills install official/mlops/saelens` |
| `simpo` | Reference-free preference alignment, simpler than DPO. | `hermes skills install official/mlops/simpo` |
| `slime` | RL post-training for LLMs with Megatron and SGLang. | `hermes skills install official/mlops/slime` |
| `tensorrt-llm` | High-throughput LLM inference on NVIDIA GPUs. | `hermes skills install official/mlops/tensorrt-llm` |
| `torchtitan` | Pretrain LLMs at scale with PyTorch 4D parallelism. | `hermes skills install official/mlops/torchtitan` |
| `axolotl` <sub>`training`</sub> | Axolotl: YAML LLM fine-tuning (LoRA, DPO, GRPO). | `hermes skills install official/mlops/training/axolotl` |
| `unsloth` <sub>`training`</sub> | Unsloth: 2-5x faster LoRA/QLoRA fine-tuning, less VRAM. | `hermes skills install official/mlops/training/unsloth` |

### payments (2)
| Skill | Keterangan | Perintah |
|---|---|---|
| `stripe-link-cli` | Agent payments via Stripe Link - cards, SPT, approvals. | `hermes skills install official/payments/stripe-link-cli` |
| `stripe-projects` | Provision SaaS services + sync creds via Stripe Projects. | `hermes skills install official/payments/stripe-projects` |

### productivity (11)
| Skill | Keterangan | Perintah |
|---|---|---|
| `box` | Box manages cloud files, sharing, search, and metadata. | `hermes skills install official/productivity/box` |
| `canvas` | Fetch Canvas LMS courses and assignments via API token. | `hermes skills install official/productivity/canvas` |
| `decision-questionnaire` | Turn an unanswerable decision into a questionnaire doc. | `hermes skills install official/productivity/decision-questionnaire` |
| `google-workspace` | Gmail, Calendar, Drive, Docs, Sheets via gws CLI or Python. | `hermes skills install official/productivity/google-workspace` |
| `here-now` | Publish sites to slug.here.now and store files in Drives. | `hermes skills install official/productivity/here-now` |
| `live-dashboard` | Build self-updating dashboards from live sources. | `hermes skills install official/productivity/live-dashboard` |
| `memento-flashcards` | Spaced-repetition flashcards: create, review, quiz, export. | `hermes skills install official/productivity/memento-flashcards` |
| `property-listings` | Present property and rental listings as desktop cards. | `hermes skills install official/productivity/property-listings` |
| `shop` | Shop catalog search, checkout, order tracking, returns. | `hermes skills install official/productivity/shop` |
| `siyuan` | Query and edit a SiYuan knowledge base via its API. | `hermes skills install official/productivity/siyuan` |
| `telephony` | Provision Twilio numbers, SMS/MMS, and AI outbound calls. | `hermes skills install official/productivity/telephony` |

### research (13)
| Skill | Keterangan | Perintah |
|---|---|---|
| `bioinformatics` | Gateway to 400+ genomics and computational biology skills. | `hermes skills install official/research/bioinformatics` |
| `blogwatcher` | Monitor blogs and RSS/Atom feeds via blogwatcher-cli tool. | `hermes skills install official/research/blogwatcher` |
| `darwinian-evolver` | Evolve prompts/regex/SQL/code with Imbue's evolution loop. | `hermes skills install official/research/darwinian-evolver` |
| `domain-intel` | Passive recon of subdomains, SSL certs, WHOIS, and DNS. | `hermes skills install official/research/domain-intel` |
| `drug-discovery` | Drug discovery: ChEMBL search, drug-likeness, interactions. | `hermes skills install official/research/drug-discovery` |
| `gitnexus-explorer` | Serve an interactive codebase knowledge graph web UI. | `hermes skills install official/research/gitnexus-explorer` |
| `llm-wiki` | Karpathy's LLM Wiki: build/query interlinked markdown KB. | `hermes skills install official/research/llm-wiki` |
| `osint-investigation` | Follow the money via public records and sanctions data. | `hermes skills install official/research/osint-investigation` |
| `parallel-cli` | Agent-native web search, deep research, and enrichment. | `hermes skills install official/research/parallel-cli` |
| `qmd` | Hybrid local search over notes, docs, and transcripts. | `hermes skills install official/research/qmd` |
| `research-paper-writing` | Write ML papers for NeurIPS/ICML/ICLR: design to submit. | `hermes skills install official/research/research-paper-writing` |
| `rss-feeds` | Read RSS, Atom, JSON feeds; discover feeds behind a page. | `hermes skills install official/research/rss-feeds` |
| `scrapling` | Scrape sites with stealth browsing and Cloudflare bypass. | `hermes skills install official/research/scrapling` |

### security (6)
| Skill | Keterangan | Perintah |
|---|---|---|
| `1password` | Set up op CLI, sign in, and read or inject secrets. | `hermes skills install official/security/1password` |
| `godmode` | Jailbreak LLMs: Parseltongue, GODMODE, ULTRAPLINIAN. | `hermes skills install official/security/godmode` |
| `oss-forensics` | GitHub supply-chain forensics: recovery, IOCs, reporting. | `hermes skills install official/security/oss-forensics` |
| `sherlock` | Find accounts for a username across 400+ platforms. | `hermes skills install official/security/sherlock` |
| `unbroker` | Remove your info from data-broker sites, by name or phone. | `hermes skills install official/security/unbroker` |
| `web-pentest` | Authorized web pentest: recon, proof-based exploits, report. | `hermes skills install official/security/web-pentest` |

### smart-home (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `openhue` | Control Philips Hue lights, scenes, rooms via OpenHue CLI. | `hermes skills install official/smart-home/openhue` |

### social-media (1)
| Skill | Keterangan | Perintah |
|---|---|---|
| `reddit-reading` | Read Reddit: subreddits, search, threads, users. No browser. | `hermes skills install official/social-media/reddit-reading` |

### software-development (10)
| Skill | Keterangan | Perintah |
|---|---|---|
| `ast-grep` | AST-aware structural code search and rewrite via ast-grep. | `hermes skills install official/software-development/ast-grep` |
| `code-wiki` | Generate wiki docs + Mermaid diagrams for any codebase. | `hermes skills install official/software-development/code-wiki` |
| `grill-me` | Adversarial plan interview before implementation. | `hermes skills install official/software-development/grill-me` |
| `hermes-agent-skill-authoring` | Author in-repo SKILL.md files: frontmatter and structure. | `hermes skills install official/software-development/hermes-agent-skill-authoring` |
| `inspecting-hermes-desktop-dom` | Read the live Hermes desktop DOM/CSS over CDP. | `hermes skills install official/software-development/inspecting-hermes-desktop-dom` |
| `node-inspect-debugger` | Debug Node.js via --inspect + Chrome DevTools Protocol CLI. | `hermes skills install official/software-development/node-inspect-debugger` |
| `pr-lens` | Draw code changes as animated architecture/data-flow SVGs. | `hermes skills install official/software-development/pr-lens` |
| `python-debugpy` | Debug Python: pdb REPL + debugpy remote (DAP). | `hermes skills install official/software-development/python-debugpy` |
| `rest-graphql-debug` | Debug REST/GraphQL APIs: status codes, auth, schemas, repro. | `hermes skills install official/software-development/rest-graphql-debug` |
| `subagent-driven-development` | Execute plans via delegate_task subagents (2-stage review). | `hermes skills install official/software-development/subagent-driven-development` |

### web-development (5)
| Skill | Keterangan | Perintah |
|---|---|---|
| `cloudflare-temporary-deploy` | Deploy a Worker live, no account, via wrangler --temporary. | `hermes skills install official/web-development/cloudflare-temporary-deploy` |
| `har-derived-api-client` | Record a site's XHR into a HAR, derive an HTTP client. | `hermes skills install official/web-development/har-derived-api-client` |
| `page-agent` | Embed an in-page natural-language GUI copilot in web apps. | `hermes skills install official/web-development/page-agent` |
| `publish-site` | Versioned site deploys to GitHub/Cloudflare/Netlify Pages. | `hermes skills install official/web-development/publish-site` |
| `scrollcraft` | Premium scroll-driven landing pages; scroll = timeline. | `hermes skills install official/web-development/scrollcraft` |

---

## 3. Kalau id ditolak

1. Cek dulu tanpa memasang: `hermes skills inspect <id>`.
2. Cari id resmi: `hermes skills search <nama>` lalu ambil identifier di baris **Source: official**.
3. Skill mlops bertingkat: `official/mlops/training/axolotl`, `official/mlops/inference/llama-cpp`,
   `official/mlops/models/segment-anything-model`, `official/mlops/evaluation/evaluating-llms-harness`.
4. Kalau `install` bilang *Could not fetch … from any source* padahal `inspect` OK
   (terjadi pada `segment-anything-model`), salin berkasnya manual — perintahnya ada
   di `hermes-pack/pasang-skill-resmi.sh` sebagai komentar `# cadangan kalau install gagal`.

## 4. Perintah rujukan

```bash
hermes skills list · browse · search <kata> · inspect <id>
hermes skills install official/<kategori>[/<sub>]/<nama> --yes
hermes skills uninstall <nama>        # tanpa --yes, konfirmasi lewat pipa: yes | …
hermes skills audit                   # pindai ulang skill dari hub
hermes skills reset <nama> --restore  # kembalikan skill bundled
```

## 5. Catatan keamanan

- Skill **official** dipasang dengan trust *official*; skill GitHub/komunitas harus
  lolos security scan, verdict *dangerous* diblokir walau `--force`.
- Contoh nyata: bundled `github` yang dipasang lewat id GitHub **diblokir**
  (50 temuan: sudo, ssh, git config) — bundled tak perlu dipasang manual.
- Versi Hermes baru (v1.1.0+) menolak sumber skills.sh & ClawHub; versi lama
  (0.19.0 dari pip) masih bisa, jadi **wajib** pakai id `official/...`.
