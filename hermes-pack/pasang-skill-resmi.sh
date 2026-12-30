#!/usr/bin/env bash
# Perintah pasang skill resmi Hermes — JALANKAN DI MESIN ANDA, bukan di sandbox.
# Sumber: https://hermesagent.com/docs/reference/skills-catalog , https://hermesagent.com/docs/reference/optional-skills-catalog , https://hermesagent.com/docs/user-guide/features/skills
# Diambil: 2026-12-30
set -u
command -v hermes >/dev/null || { echo "hermes tidak ada di PATH"; exit 1; }
echo "== skill bawaan (bundled): tidak perlu dipasang =="
hermes skills list

echo "== autonomous-ai-agents =="
hermes skills install official/autonomous-ai-agents/agent-merge-conflict-arbiter
hermes skills install official/autonomous-ai-agents/antigravity-cli
hermes skills install official/autonomous-ai-agents/blackbox
hermes skills install official/autonomous-ai-agents/dynamic-workflow
hermes skills install official/autonomous-ai-agents/grok
hermes skills install official/autonomous-ai-agents/opencode
hermes skills install official/autonomous-ai-agents/openhands

echo "== blockchain =="
hermes skills install official/blockchain/evm
hermes skills install official/blockchain/hyperliquid
hermes skills install official/blockchain/solana

echo "== communication =="
hermes skills install official/communication/one-three-one-rule

echo "== creative =="
hermes skills install official/creative/ai-presenter-video
hermes skills install official/creative/anatomy
hermes skills install official/creative/archify
hermes skills install official/creative/ascii-art
hermes skills install official/creative/auteur
hermes skills install official/creative/baoyu-article-illustrator
hermes skills install official/creative/baoyu-comic
hermes skills install official/creative/brag
hermes skills install official/creative/brag-slim
hermes skills install official/creative/comfyui
hermes skills install official/creative/concept-diagrams
hermes skills install official/creative/creative-ideation
hermes skills install official/creative/design-md
hermes skills install official/creative/draw-your-font
hermes skills install official/creative/dream-loop
hermes skills install official/creative/excalidraw
hermes skills install official/creative/heartmula
hermes skills install official/creative/hyperframes
hermes skills install official/creative/impeccable
hermes skills install official/creative/ip-as-logo
hermes skills install official/creative/kanban-video-orchestrator
hermes skills install official/creative/meme-generation
hermes skills install official/creative/mono-color
hermes skills install official/creative/pixel-art
hermes skills install official/creative/pretext
hermes skills install official/creative/simple-english
hermes skills install official/creative/sketch
hermes skills install official/creative/social-media-content-calendar
hermes skills install official/creative/system-atlas
hermes skills install official/creative/tldraw-offline
hermes skills install official/creative/unreal-mcp

echo "== data-science =="
hermes skills install official/data-science/jupyter-notebook

echo "== devops =="
hermes skills install official/devops/actual-setup
hermes skills install official/devops/docker-management
hermes skills install official/devops/hermes-s6-container-supervision
hermes skills install official/devops/inference-sh-cli
hermes skills install official/devops/pinggy-tunnel
hermes skills install official/devops/setup-wizard-generator
hermes skills install official/devops/watchers

echo "== dogfood =="
hermes skills install official/dogfood/adversarial-ux-test

echo "== email =="
hermes skills install official/email/agentmail

echo "== finance =="
hermes skills install official/finance/3-statement-model
hermes skills install official/finance/comps-analysis
hermes skills install official/finance/dcf-model
hermes skills install official/finance/excel-author
hermes skills install official/finance/lbo-model
hermes skills install official/finance/merger-model
hermes skills install official/finance/polymarket
hermes skills install official/finance/pptx-author
hermes skills install official/finance/stocks

echo "== gaming =="
hermes skills install official/gaming/minecraft-modpack-server
hermes skills install official/gaming/pokemon-player

echo "== health =="
hermes skills install official/health/fitness-nutrition
hermes skills install official/health/neuroskill-bci

echo "== mcp =="
hermes skills install official/mcp/fastmcp
hermes skills install official/mcp/mcp-oauth-remote-gateway
hermes skills install official/mcp/mcporter

echo "== media =="
hermes skills install official/media/gif-search
hermes skills install official/media/songsee

echo "== mlops =="
hermes skills install official/mlops/accelerate
hermes skills install official/mlops/chroma
# id bertingkat (sub-folder resmi: evaluation)
hermes skills install official/mlops/evaluation/evaluating-llms-harness
hermes skills install official/mlops/faiss
hermes skills install official/mlops/flash-attention
# id bertingkat (sub-folder resmi: inference)
hermes skills install official/mlops/inference/llama-cpp
# id bertingkat (sub-folder resmi: inference)
hermes skills install official/mlops/inference/serving-llms-vllm
hermes skills install official/mlops/lambda-labs
hermes skills install official/mlops/modal
# id bertingkat (sub-folder resmi: models)
hermes skills install official/mlops/models/segment-anything-model
# catatan: Uji 2026-12-10: `inspect` OK tapi `install` GAGAL upstream ("Could not fetch from any source") padahal berkasnya ada di repo. Cadangan: salin manual (lihat pasang_cadangan).
# cadangan kalau install gagal: mkdir -p ~/.hermes/skills/mlops/models/segment-anything-model/references && B=https://raw.githubusercontent.com/NousResearch/hermes-agent/main/optional-skills/mlops/models/segment-anything-model && curl -sfL $B/SKILL.md -o ~/.hermes/skills/mlops/models/segment-anything-model/SKILL.md && curl -sfL $B/references/advanced-usage.md -o ~/.hermes/skills/mlops/models/segment-anything-model/references/advanced-usage.md && curl -sfL $B/references/troubleshooting.md -o ~/.hermes/skills/mlops/models/segment-anything-model/references/troubleshooting.md
hermes skills install official/mlops/nemo-curator
hermes skills install official/mlops/obliteratus
hermes skills install official/mlops/peft
hermes skills install official/mlops/pytorch-fsdp
hermes skills install official/mlops/pytorch-lightning
# id bertingkat (sub-folder resmi: research)
hermes skills install official/mlops/research/dspy
hermes skills install official/mlops/saelens
hermes skills install official/mlops/simpo
hermes skills install official/mlops/slime
hermes skills install official/mlops/tensorrt-llm
hermes skills install official/mlops/torchtitan
# id bertingkat (sub-folder resmi: training)
hermes skills install official/mlops/training/axolotl
# id bertingkat (sub-folder resmi: training)
hermes skills install official/mlops/training/unsloth

echo "== payments =="
hermes skills install official/payments/stripe-link-cli
hermes skills install official/payments/stripe-projects

echo "== productivity =="
hermes skills install official/productivity/box
hermes skills install official/productivity/canvas
hermes skills install official/productivity/decision-questionnaire
hermes skills install official/productivity/google-workspace
hermes skills install official/productivity/here-now
hermes skills install official/productivity/live-dashboard
hermes skills install official/productivity/memento-flashcards
hermes skills install official/productivity/property-listings
hermes skills install official/productivity/shop
hermes skills install official/productivity/siyuan
hermes skills install official/productivity/telephony

echo "== research =="
hermes skills install official/research/bioinformatics
hermes skills install official/research/blogwatcher
hermes skills install official/research/darwinian-evolver
hermes skills install official/research/domain-intel
hermes skills install official/research/drug-discovery
hermes skills install official/research/gitnexus-explorer
hermes skills install official/research/llm-wiki
hermes skills install official/research/osint-investigation
hermes skills install official/research/parallel-cli
hermes skills install official/research/qmd
hermes skills install official/research/research-paper-writing
hermes skills install official/research/rss-feeds
hermes skills install official/research/scrapling

echo "== security =="
hermes skills install official/security/1password
hermes skills install official/security/godmode
hermes skills install official/security/oss-forensics
hermes skills install official/security/sherlock
hermes skills install official/security/unbroker
hermes skills install official/security/web-pentest

echo "== smart-home =="
hermes skills install official/smart-home/openhue

echo "== social-media =="
hermes skills install official/social-media/reddit-reading

echo "== software-development =="
hermes skills install official/software-development/ast-grep
hermes skills install official/software-development/code-wiki
hermes skills install official/software-development/grill-me
hermes skills install official/software-development/hermes-agent-skill-authoring
hermes skills install official/software-development/inspecting-hermes-desktop-dom
hermes skills install official/software-development/node-inspect-debugger
hermes skills install official/software-development/pr-lens
hermes skills install official/software-development/python-debugpy
hermes skills install official/software-development/rest-graphql-debug
hermes skills install official/software-development/subagent-driven-development

echo "== web-development =="
hermes skills install official/web-development/cloudflare-temporary-deploy
hermes skills install official/web-development/har-derived-api-client
hermes skills install official/web-development/page-agent
hermes skills install official/web-development/publish-site
hermes skills install official/web-development/scrollcraft

echo "== selesai. skill baru aktif di sesi berikutnya =="
