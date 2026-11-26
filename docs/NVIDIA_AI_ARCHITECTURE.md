# NVIDIA AI architecture for CareerAI

## One route, seven prompt skills
`frontend/app/api/ai/route.ts` is a server-side route, so the browser never sees the NVIDIA key. The seven task prompts live in `frontend/lib/aiSkills.ts` (resume structuring, resume review, job fit, career planning, mock interview, job shortlist, report explainer). They are application-level prompt modules that all call the same hosted model — not seven separate NVIDIA skill packages.

## Model selection (why "HTTP 404" / "end of life" no longer stops the app)
NVIDIA's hosted catalogue changes often: previews are not enabled for every key and models get retired. The route therefore:
1. requires a signed-in Supabase user (the Bearer token is verified) and limits each user to 10 requests per minute;
2. reads `GET {NVIDIA_API_BASE}/models` to see which models **your key** can use;
3. tries `NVIDIA_MODEL` (if set), then `NVIDIA_FALLBACK_MODELS`, then built-in candidates (`nvidia/nemotron-3.5-lightning-30b-a3b`, `google/gemma-4-31b-it`, `openai/gpt-oss-20b`, `deepseek-ai/deepseek-v4.1-flash`, `z-ai/glm-5.3-flash`, `nvidia/nemotron-3-ultra-550b-a55b`), skipping any that return 404 / 410 / 5xx or an "end of life / not found" message;
4. remembers the first model that answers for 10 minutes and shows which model was used (and, on failure, what was tried) in the UI.

These IDs were current in October 2026 but will age. To pin one, set `NVIDIA_MODEL` to an ID copied from a model's "Get API Code" sample on build.nvidia.com.

## Grounding
The "Insert my profile" button builds the prompt from the signed-in student's own Supabase rows (profile, skills, education, projects, certifications) — a small, user-scoped retrieval step. A vector-search RAG pipeline (NVIDIA's *Build a RAG Pipeline* blueprint) is **not** included and should not be claimed.

## What stays deterministic (SQL / application code, never AI)
Roles and access control, eligibility (open / deadline / minimum CGPA), application status, counts and reports, and the skill **match %** on job cards (`frontend/lib/skillMatch.ts`: the average of min(your level ÷ required level, 1) over the required skills).
