"""End-to-end API tests for BriefReady backend (including Clerk JWT & LLM fallback checks)."""

from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.database import repo
from app.main import app

client = TestClient(app)

SAMPLE_REQUEST = (
    "Hi, we need a modern, premium, simple SaaS analytics dashboard for B2B sales teams ASAP. "
    "It must support Stripe subscriptions, CRM sync via HubSpot API, admin dashboard, and mobile app. "
    "We are on a tight budget and want to launch in 2 weeks."
)


def _dev_settings() -> Settings:
    return Settings(
        _env_file=None,
        clerk_issuer="",
        clerk_jwks_url="",
        clerk_secret_key="",
        allow_dev_auth_fallback=True,
        gemini_api_key="",
        mongodb_uri="",
    )


def setup_function() -> None:
    repo.clear_memory()
    app.dependency_overrides[get_settings] = _dev_settings


def teardown_function() -> None:
    app.dependency_overrides.clear()


def test_health_endpoint() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["tagline"] == "Clarity Before Commitment."


def test_analyze_exact_quotes_vague_terms_and_contradictions() -> None:
    resp = client.post(
        "/api/analyze",
        json={"raw_request": SAMPLE_REQUEST, "project_title": "SalesPulse SaaS MVP"},
        headers={"X-Dev-User-Id": "owner_alpha"},
    )
    assert resp.status_code == 200
    data = resp.json()

    assert data["project_title"] == "SalesPulse SaaS MVP"
    flagged_terms = {v["term"].lower() for v in data["vague_terms"]}
    assert {"modern", "premium", "simple", "asap"}.issubset(flagged_terms)

    # Every confirmed/unclear item must carry verbatim source quote
    for req in data["requirements"]:
        if req["ai_status"] in ("confirmed", "unclear"):
            assert req["source_quote"] in SAMPLE_REQUEST
            assert req["grounded"] is True
        else:
            assert req["source_quote"] == ""

    # Contradictions detected (urgent/2 weeks + complex scope; tight budget + premium)
    assert len(data["contradictions"]) >= 2
    assert len(data["clarification_questions"]) >= 3
    assert "indicative" in data["completeness"]["label"].lower()
    assert "does not guarantee" in data["completeness"]["disclaimer"].lower()


def test_owner_id_isolation_and_crud_lifecycle() -> None:
    # Create project as owner_a
    create_resp = client.post(
        "/api/projects",
        json={"raw_request": SAMPLE_REQUEST, "title": "Alpha Brief", "client_name": "Acme"},
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert create_resp.status_code == 201
    proj = create_resp.json()
    proj_id = proj["id"]
    assert proj["owner_id"] == "owner_a"
    assert proj["current_version"] == 1

    # owner_b cannot see or access owner_a's project
    list_b = client.get("/api/projects", headers={"X-Dev-User-Id": "owner_b"})
    assert list_b.status_code == 200
    assert list_b.json() == []

    get_b = client.get(f"/api/projects/{proj_id}", headers={"X-Dev-User-Id": "owner_b"})
    assert get_b.status_code == 404

    del_b = client.delete(f"/api/projects/{proj_id}", headers={"X-Dev-User-Id": "owner_b"})
    assert del_b.status_code == 404

    # owner_a updates editable brief -> version increments
    brief = proj["brief"]
    brief["budget_summary"] = "$25,000 - $35,000 confirmed on call"
    upd_resp = client.put(
        f"/api/projects/{proj_id}",
        json={"brief": brief, "change_summary": "Added confirmed budget range"},
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert upd_resp.status_code == 200
    updated = upd_resp.json()
    assert updated["current_version"] == 2
    assert len(updated["versions"]) == 2
    assert "$25,000" in updated["brief"]["budget_summary"]


def test_manual_override_preserves_original_ai_status() -> None:
    proj = client.post(
        "/api/projects",
        json={"raw_request": SAMPLE_REQUEST, "title": "Override Test"},
        headers={"X-Dev-User-Id": "owner_a"},
    ).json()
    target = next(r for r in proj["requirements"] if r["ai_status"] == "unclear")
    orig_ai = target["ai_status"]

    ov_resp = client.patch(
        f"/api/projects/{proj['id']}/requirements/{target['id']}/override",
        json={"manual_override": "confirmed", "override_note": "Client confirmed via email"},
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert ov_resp.status_code == 200
    updated_proj = ov_resp.json()
    updated_req = next(r for r in updated_proj["requirements"] if r["id"] == target["id"])

    assert updated_req["ai_status"] == orig_ai
    assert updated_req["manual_override"] == "confirmed"
    assert updated_req["override_note"] == "Client confirmed via email"
    assert updated_proj["completeness"]["overridden_count"] == 1


def test_deliverables_and_exports_markdown_pdf() -> None:
    proj = client.post(
        "/api/projects",
        json={"raw_request": SAMPLE_REQUEST, "title": "Export Brief"},
        headers={"X-Dev-User-Id": "owner_a"},
    ).json()
    del_id = proj["deliverables"][0]["id"]

    toggle_resp = client.patch(
        f"/api/projects/{proj['id']}/deliverables/{del_id}",
        json={"completed": True},
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert toggle_resp.status_code == 200
    assert toggle_resp.json()["deliverables"][0]["completed"] is True

    add_resp = client.post(
        f"/api/projects/{proj['id']}/deliverables",
        json={"title": "API Rate Limit Spec", "category": "Backend", "description": "Document HubSpot limits"},
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert add_resp.status_code == 200
    assert any(d["title"] == "API Rate Limit Spec" for d in add_resp.json()["deliverables"])

    md_resp = client.get(
        f"/api/projects/{proj['id']}/export/markdown",
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert md_resp.status_code == 200
    assert "Prioritised Clarification Questions" in md_resp.text
    assert "Open & Unresolved Items" in md_resp.text
    assert "Clarity Before Commitment." in md_resp.text

    pdf_resp = client.get(
        f"/api/projects/{proj['id']}/export/pdf",
        headers={"X-Dev-User-Id": "owner_a"},
    )
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")


def test_clerk_configured_blocks_dev_fallback_and_verifies_rs256_jwt() -> None:
    issuer = "https://magnetic-shiner-545.clerk.accounts.dev"
    clerk_settings = Settings(
        _env_file=None,
        clerk_issuer=f"{issuer}/",  # verify trailing slash normalization
        clerk_jwks_url=f"{issuer}/.well-known/jwks.json",
        allow_dev_auth_fallback=True,
        gemini_api_key="AQ.non_standard_test_value",
    )
    app.dependency_overrides[get_settings] = lambda: clerk_settings

    # Dev header alone must NOT bypass Clerk verification when Clerk is configured
    denied = client.get("/api/me", headers={"X-Dev-User-Id": "attacker_dev"})
    assert denied.status_code == 401

    # Valid Clerk token path (real RS256 signing when cryptography is installed,
    # otherwise mocked jwt.decode to still verify issuer/JWKS/claim wiring).
    fake_jwk = MagicMock()
    try:
        import jwt as pyjwt
        from cryptography.hazmat.primitives.asymmetric import rsa

        private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public_key = private_key.public_key()
        token = pyjwt.encode(
            {
                "sub": "user_clerk_123",
                "iss": issuer,
                "email": "lead@example.com",
                "name": "BriefReady Tester",
            },
            private_key,
            algorithm="RS256",
        )
        fake_jwk.get_signing_key_from_jwt.return_value = SimpleNamespace(key=public_key)
        with patch("app.auth._get_jwk_client", return_value=fake_jwk):
            ok = client.get("/api/me", headers={"Authorization": f"Bearer {token}"})
    except ImportError:
        fake_jwk.get_signing_key_from_jwt.return_value = SimpleNamespace(key="mock-pub-key")
        decoded_claims = {
            "sub": "user_clerk_123",
            "iss": issuer,
            "email": "lead@example.com",
            "name": "BriefReady Tester",
        }
        with (
            patch("app.auth._get_jwk_client", return_value=fake_jwk),
            patch("app.auth.jwt.decode", return_value=decoded_claims) as mock_decode,
        ):
            ok = client.get("/api/me", headers={"Authorization": "Bearer fake.jwt.token"})
            _, kwargs = mock_decode.call_args
            assert kwargs["algorithms"] == ["RS256"]
            assert kwargs["issuer"] == issuer
            assert kwargs["leeway"] == 10

    assert ok.status_code == 200
    user = ok.json()
    assert user["user_id"] == "user_clerk_123"
    assert user["auth_mode"] == "clerk"


def test_invalid_gemini_key_falls_back_cleanly() -> None:
    bad_key = "AQ.test_invalid_format_key_should_never_leak"
    settings_with_bad_gemini = Settings(
        _env_file=None,
        clerk_issuer="",
        clerk_jwks_url="",
        allow_dev_auth_fallback=True,
        llm_provider="gemini",
        gemini_api_key=bad_key,
    )
    app.dependency_overrides[get_settings] = lambda: settings_with_bad_gemini

    with patch("app.services.langchain_pipeline.get_settings", return_value=settings_with_bad_gemini):
        resp = client.post(
            "/api/analyze",
            json={"raw_request": SAMPLE_REQUEST, "project_title": "Fallback Check"},
        )
    assert resp.status_code == 200
    body = resp.text
    assert bad_key not in body
    data = resp.json()
    assert data["telemetry"]["engine"] == "heuristic_fallback"
    stage_ids = [s["stage"] for s in data["telemetry"]["stages"]]
    assert "langchain_llm" not in stage_ids


def test_questions_are_client_specific_and_anchored() -> None:
    portfolio_req = (
        "I need a minimal developer portfolio website to showcase 5 case studies, "
        "my GitHub projects, and a downloadable resume PDF."
    )
    fitness_req = (
        "We want a fitness booking app with trainer schedules, class memberships, "
        "Stripe payments, and member workout tracking. Needs to launch ASAP on a tight budget."
    )

    p_resp = client.post(
        "/api/analyze",
        json={"raw_request": portfolio_req, "project_title": "Maya Dev Portfolio"},
    )
    f_resp = client.post(
        "/api/analyze",
        json={"raw_request": fitness_req, "project_title": "PulseFit Studio App"},
    )
    assert p_resp.status_code == 200
    assert f_resp.status_code == 200

    p_qs = p_resp.json()["clarification_questions"]
    f_qs = f_resp.json()["clarification_questions"]
    assert len(p_qs) >= 3
    assert len(f_qs) >= 3

    # Every question in both briefs must carry a concrete anchor (`source_quote` or `gap_key`)
    for q in p_qs + f_qs:
        assert (q.get("source_quote") or "").strip() or (q.get("gap_key") or "").strip()

    p_texts = {q["question"] for q in p_qs}
    f_texts = {q["question"] for q in f_qs}
    # Zero identical boilerplate question text shared between unrelated briefs
    assert p_texts.isdisjoint(f_texts)

    p_blob = " ".join(p_texts).lower()
    f_blob = " ".join(f_texts).lower()
    assert "maya dev portfolio" in p_blob
    assert any(term in p_blob for term in ("portfolio", "case studies", "resume", "minimal"))
    assert "pulsefit studio app" in f_blob
    assert any(term in f_blob for term in ("stripe", "booking", "trainer", "fitness", "tight budget"))


def test_demo_session_is_isolated_read_only_and_seeded() -> None:
    import asyncio
    from app.services.demo_seed import ensure_demo_workspace_seeded

    # Create a real user project first
    real_resp = client.post(
        "/api/projects",
        json={"raw_request": SAMPLE_REQUEST, "title": "Private Real Brief"},
        headers={"X-Dev-User-Id": "real_owner_x"},
    )
    assert real_resp.status_code == 201
    real_id = real_resp.json()["id"]

    # Mint signed demo session token
    asyncio.run(ensure_demo_workspace_seeded())
    demo_resp = client.post("/api/demo/session")
    assert demo_resp.status_code == 200
    demo_data = demo_resp.json()
    assert demo_data["read_only"] is True
    assert demo_data["user"]["is_demo"] is True
    assert demo_data["user"]["auth_mode"] == "demo_session"
    demo_headers = {"Authorization": f"Bearer {demo_data['token']}"}

    # Demo user sees ONLY demo projects — never real user projects
    demo_list = client.get("/api/projects", headers=demo_headers)
    assert demo_list.status_code == 200
    ids = [p["id"] for p in demo_list.json()]
    assert "demo_salespulse_saas" in ids
    assert real_id not in ids

    # Demo user cannot read real user's project
    assert client.get(f"/api/projects/{real_id}", headers=demo_headers).status_code == 404

    # Demo user is strictly read-only on mutations (403)
    assert (
        client.post(
            "/api/projects",
            json={"raw_request": SAMPLE_REQUEST, "title": "Should Fail"},
            headers=demo_headers,
        ).status_code
        == 403
    )
    assert client.delete("/api/projects/demo_salespulse_saas", headers=demo_headers).status_code == 403

    # Tampered demo token is rejected (401)
    bad_headers = {"Authorization": f"Bearer {demo_data['token']}tamper"}
    assert client.get("/api/me", headers=bad_headers).status_code == 401

    # Demo user can export PDF of demo brief
    pdf_resp = client.get("/api/projects/demo_salespulse_saas/export/pdf", headers=demo_headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF-")


def test_reanalyze_preserves_overrides_answers_and_deliverables() -> None:
    proj = client.post(
        "/api/projects",
        json={"raw_request": SAMPLE_REQUEST, "title": "Preserve Test"},
        headers={"X-Dev-User-Id": "owner_preserve"},
    ).json()
    pid = proj["id"]

    # Override one requirement
    req_target = next(r for r in proj["requirements"] if r["ai_status"] == "unclear")
    ov = client.patch(
        f"/api/projects/{pid}/requirements/{req_target['id']}/override",
        json={"manual_override": "confirmed", "override_note": "Verified on call"},
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    assert ov.status_code == 200
    # Override now creates a version snapshot
    assert ov.json()["current_version"] == 2

    # Answer a question
    q_target = proj["clarification_questions"][0]
    qa = client.patch(
        f"/api/projects/{pid}/questions/{q_target['id']}",
        json={"answered": True, "answer_note": "Budget cap is $30k fixed."},
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    assert qa.status_code == 200

    # Check a deliverable & add custom deliverable
    del_target = proj["deliverables"][0]
    client.patch(
        f"/api/projects/{pid}/deliverables/{del_target['id']}",
        json={"completed": True},
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    added = client.post(
        f"/api/projects/{pid}/deliverables",
        json={"title": "Security Sign-Off", "category": "Custom", "description": "Final review"},
        headers={"X-Dev-User-Id": "owner_preserve"},
    ).json()
    custom_id = next(d["id"] for d in added["deliverables"] if d["title"] == "Security Sign-Off")

    # Edit custom deliverable description
    edited = client.patch(
        f"/api/projects/{pid}/deliverables/{custom_id}",
        json={"description": "Updated final review"},
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    assert edited.status_code == 200

    # Re-analyze with an extra sentence (preserving core request)
    updated_req_text = SAMPLE_REQUEST + " Our team will provide final brand copy."
    re_resp = client.post(
        f"/api/projects/{pid}/reanalyze",
        json={"raw_request": updated_req_text, "project_title": "Preserve Test"},
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    assert re_resp.status_code == 200
    re_proj = re_resp.json()

    # Check override preserved
    preserved_req = next(
        (r for r in re_proj["requirements"] if r["source_quote"] == req_target["source_quote"]),
        None,
    )
    assert preserved_req is not None
    assert preserved_req["manual_override"] == "confirmed"
    assert preserved_req["override_note"] == "Verified on call"

    # Check deliverable checked + custom preserved
    assert any(d["title"] == del_target["title"] and d["completed"] for d in re_proj["deliverables"])
    assert any(d["title"] == "Security Sign-Off" and d["description"] == "Updated final review" for d in re_proj["deliverables"])

    # Check explicit responsibilities extracted & non-hallucinated dependencies marked TBC
    assert "provide final brand copy" in re_proj["brief"]["responsibilities"].lower()
    assert "to be confirmed" in re_proj["brief"]["dependencies"].lower()

    # Delete custom deliverable works
    del_resp = client.delete(
        f"/api/projects/{pid}/deliverables/{custom_id}",
        headers={"X-Dev-User-Id": "owner_preserve"},
    )
    assert del_resp.status_code == 200
    assert not any(d["id"] == custom_id for d in del_resp.json()["deliverables"])


def test_production_fails_closed_for_unset_clerk_and_mongodb() -> None:
    import asyncio
    import pytest
    from app.database import ProjectRepository

    prod_settings = Settings(
        _env_file=None,
        app_env="production",
        clerk_issuer="",
        clerk_jwks_url="",
        allow_dev_auth_fallback=True,
        mongodb_uri="",
    )
    app.dependency_overrides[get_settings] = lambda: prod_settings
    resp = client.get("/api/me", headers={"X-Dev-User-Id": "spoofed_user"})
    assert resp.status_code == 503

    with patch("app.database.get_settings", return_value=prod_settings):
        with pytest.raises(RuntimeError, match="MONGODB_URI"):
            asyncio.run(ProjectRepository().connect())


def test_railway_mongo_url_fallback_and_cors_regex() -> None:
    railway_settings = Settings(
        _env_file=None,
        mongodb_uri="",
        mongo_url="mongodb://mongo:pass@containers-us-west.railway.app:27017",
        cors_origin_regex=r"https://.*\.vercel\.app",
    )
    assert railway_settings.effective_mongodb_uri == "mongodb://mongo:pass@containers-us-west.railway.app:27017"
    assert railway_settings.cors_origin_regex == r"https://.*\.vercel\.app"


def test_repo_reference_validation_and_analyze_integration() -> None:
    from app.schemas import RepoReferenceContext
    from app.services.repo_context import parse_github_repo_url

    # SSRF / non-github.com URLs must be rejected
    owner, repo_name, _, err = parse_github_repo_url("http://127.0.0.1:8000/owner/repo")
    assert owner is None and repo_name is None and err is not None

    owner2, repo2, _, err2 = parse_github_repo_url("https://evil.com/owner/repo")
    assert owner2 is None and repo2 is None and err2 is not None

    ok_owner, ok_repo, ok_branch, ok_err = parse_github_repo_url(
        "https://github.com/Tanushk-glitch/BriefReady.git", "main"
    )
    assert ok_owner == "Tanushk-glitch"
    assert ok_repo == "BriefReady"
    assert ok_branch == "main"
    assert ok_err is None

    mock_repo = RepoReferenceContext(
        repo_url="https://github.com/Tanushk-glitch/BriefReady",
        repo_slug="Tanushk-glitch/BriefReady",
        branch="main",
        status="linked",
        status_detail="Linked (Tanushk-glitch/BriefReady @ main)",
        primary_language="Python",
        file_paths=["backend/app/main.py", "frontend/src/App.jsx"],
        detected_stack=["Python", "FastAPI", "React"],
    )

    async def _fake_fetch(repo_url=None, repo_branch=None):
        return mock_repo if repo_url else None

    with patch("app.services.langchain_pipeline.fetch_repo_context", side_effect=_fake_fetch):
        resp = client.post(
            "/api/analyze",
            headers={"X-Dev-User-Id": "owner_alpha"},
            json={
                "project_title": "Repo Grounded Brief",
                "raw_request": "We need a client brief portal with PDF export and Google login.",
                "repo_url": "https://github.com/Tanushk-glitch/BriefReady",
                "repo_branch": "main",
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["repo_context"]["status"] == "linked"
    assert data["repo_context"]["repo_slug"] == "Tanushk-glitch/BriefReady"
    assert "Tanushk-glitch/BriefReady" in data["brief"]["technical_notes"]
    assert data["telemetry"]["repo_context"]["repo_slug"] == "Tanushk-glitch/BriefReady"




