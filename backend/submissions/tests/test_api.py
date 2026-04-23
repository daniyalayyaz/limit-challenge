"""
API-level tests for the submissions endpoints.

Covers: list pagination, all seven filters, detail retrieval, broker list,
and the computed fields (document_count, note_count, latest_note).

Note on r.data vs r.json():
  r.data is the pre-render Python dict (always snake_case).
  r.json() is the camelCase JSON after CamelCaseJSONRenderer runs.
  Tests against the data layer use r.data (snake_case); the broker field
  test explicitly checks r.json() to confirm the camelCase wire format.
"""

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from submissions.models import Broker, Company, Contact, Document, Note, Submission, TeamMember


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_broker(name="Test Broker") -> Broker:
    return Broker.objects.create(name=name, primary_contact_email="broker@example.com")


def make_company(legal_name="Test Corp") -> Company:
    return Company.objects.create(
        legal_name=legal_name, industry="Tech", headquarters_city="NYC"
    )


def make_owner() -> TeamMember:
    import uuid
    return TeamMember.objects.create(
        full_name="Jane Owner", email=f"owner-{uuid.uuid4().hex[:6]}@example.com"
    )


def make_submission(broker=None, company=None, owner=None, **kwargs) -> Submission:
    return Submission.objects.create(
        broker=broker or make_broker(),
        company=company or make_company(),
        owner=owner or make_owner(),
        status=kwargs.pop("status", "new"),
        priority=kwargs.pop("priority", "medium"),
        summary=kwargs.pop("summary", "A test submission."),
        **kwargs,
    )


def set_created_at(sub: Submission, dt) -> None:
    """Override auto_now_add created_at via a direct UPDATE."""
    Submission.objects.filter(pk=sub.pk).update(created_at=dt)


# ---------------------------------------------------------------------------
# Submissions list
# ---------------------------------------------------------------------------

class SubmissionsListTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.broker = make_broker("Alpha Brokers")
        self.company = make_company("Acme Corp")
        self.owner = make_owner()

    def _url(self, **params):
        from urllib.parse import urlencode
        qs = urlencode({k: v for k, v in params.items() if v is not None})
        return f"/api/submissions/?{qs}" if qs else "/api/submissions/"

    # ------------------------------------------------------------------
    # Pagination
    # ------------------------------------------------------------------

    def test_list_returns_paginated_response(self):
        for _ in range(3):
            make_submission(broker=self.broker, company=self.company, owner=self.owner)
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 200)
        self.assertIn("count", r.data)
        self.assertIn("results", r.data)
        self.assertEqual(r.data["count"], 3)

    def test_page_2_returns_correct_slice(self):
        for _ in range(12):
            make_submission(broker=self.broker, company=self.company, owner=self.owner)
        r = self.client.get(self._url(page=2))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data["results"]), 2)  # 12 total, 10 per page → 2 on page 2

    # ------------------------------------------------------------------
    # Computed fields
    # ------------------------------------------------------------------

    def test_list_includes_document_and_note_counts(self):
        sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Document.objects.create(submission=sub, title="Doc 1", doc_type="Summary")
        Document.objects.create(submission=sub, title="Doc 2", doc_type="Contract")
        Note.objects.create(submission=sub, author_name="Alice", body="First note.")

        r = self.client.get(self._url())
        result = r.data["results"][0]
        self.assertEqual(result["document_count"], 2)
        self.assertEqual(result["note_count"], 1)

    def test_list_includes_latest_note_preview(self):
        sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Note.objects.create(submission=sub, author_name="Alice", body="Older note.")
        Note.objects.create(submission=sub, author_name="Bob", body="Newer note.")

        r = self.client.get(self._url())
        latest = r.data["results"][0]["latest_note"]
        self.assertIsNotNone(latest)
        self.assertEqual(latest["author_name"], "Bob")
        self.assertIn("body_preview", latest)
        self.assertIn("created_at", latest)

    def test_latest_note_is_none_when_no_notes(self):
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        r = self.client.get(self._url())
        self.assertIsNone(r.data["results"][0]["latest_note"])

    # ------------------------------------------------------------------
    # Filters: status
    # ------------------------------------------------------------------

    def test_filter_status(self):
        make_submission(broker=self.broker, company=self.company, owner=self.owner, status="new")
        make_submission(broker=self.broker, company=self.company, owner=self.owner, status="closed")

        r = self.client.get(self._url(status="new"))
        self.assertEqual(r.data["count"], 1)
        self.assertEqual(r.data["results"][0]["status"], "new")

    def test_filter_status_case_insensitive(self):
        make_submission(
            broker=self.broker, company=self.company, owner=self.owner, status="in_review"
        )
        r = self.client.get(self._url(status="IN_REVIEW"))
        self.assertEqual(r.data["count"], 1)

    # ------------------------------------------------------------------
    # Filters: broker_id
    # ------------------------------------------------------------------

    def test_filter_priority(self):
        make_submission(broker=self.broker, company=self.company, owner=self.owner, priority="high")
        make_submission(broker=self.broker, company=self.company, owner=self.owner, priority="low")

        r = self.client.get(self._url(priority="high"))
        self.assertEqual(r.data["count"], 1)
        self.assertEqual(r.data["results"][0]["priority"], "high")

    def test_filter_priority_case_insensitive(self):
        make_submission(broker=self.broker, company=self.company, owner=self.owner, priority="high")
        r = self.client.get(self._url(priority="HIGH"))
        self.assertEqual(r.data["count"], 1)

    def test_filter_broker_id(self):
        broker2 = make_broker("Beta Brokers")
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=broker2, company=self.company, owner=self.owner)

        r = self.client.get(self._url(broker_id=self.broker.pk))
        self.assertEqual(r.data["count"], 1)
        self.assertEqual(r.data["results"][0]["broker"]["name"], "Alpha Brokers")

    # ------------------------------------------------------------------
    # Filters: company_search
    # ------------------------------------------------------------------

    def test_filter_company_search(self):
        company2 = make_company("Widget LLC")
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=self.broker, company=company2, owner=self.owner)

        r = self.client.get(self._url(company_search="acme"))
        self.assertEqual(r.data["count"], 1)
        self.assertEqual(r.data["results"][0]["company"]["legal_name"], "Acme Corp")

    # ------------------------------------------------------------------
    # Filters: created_from / created_to
    # ------------------------------------------------------------------

    def test_filter_created_from(self):
        old_sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        recent_sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)

        set_created_at(old_sub, timezone.now() - timedelta(days=10))
        set_created_at(recent_sub, timezone.now() - timedelta(days=2))

        cutoff = (date.today() - timedelta(days=5)).isoformat()
        r = self.client.get(self._url(created_from=cutoff))
        self.assertEqual(r.data["count"], 1)

    def test_filter_created_to(self):
        old_sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        recent_sub = make_submission(broker=self.broker, company=self.company, owner=self.owner)

        set_created_at(old_sub, timezone.now() - timedelta(days=10))
        set_created_at(recent_sub, timezone.now() - timedelta(days=2))

        cutoff = (date.today() - timedelta(days=5)).isoformat()
        r = self.client.get(self._url(created_to=cutoff))
        self.assertEqual(r.data["count"], 1)

    # ------------------------------------------------------------------
    # Filters: has_documents / has_notes
    # ------------------------------------------------------------------

    def test_filter_has_documents_true(self):
        sub_with = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Document.objects.create(submission=sub_with, title="Doc", doc_type="Summary")

        r = self.client.get(self._url(has_documents="true"))
        self.assertEqual(r.data["count"], 1)

    def test_filter_has_documents_false(self):
        sub_with = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Document.objects.create(submission=sub_with, title="Doc", doc_type="Summary")

        r = self.client.get(self._url(has_documents="false"))
        self.assertEqual(r.data["count"], 1)

    def test_filter_has_notes_true(self):
        sub_with = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Note.objects.create(submission=sub_with, author_name="Alice", body="Note body.")

        r = self.client.get(self._url(has_notes="true"))
        self.assertEqual(r.data["count"], 1)

    def test_filter_has_notes_false(self):
        sub_with = make_submission(broker=self.broker, company=self.company, owner=self.owner)
        make_submission(broker=self.broker, company=self.company, owner=self.owner)
        Note.objects.create(submission=sub_with, author_name="Alice", body="Note body.")

        r = self.client.get(self._url(has_notes="false"))
        self.assertEqual(r.data["count"], 1)


# ---------------------------------------------------------------------------
# Submission detail
# ---------------------------------------------------------------------------

class SubmissionDetailTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.broker = make_broker()
        self.company = make_company()
        self.owner = make_owner()
        self.sub = make_submission(
            broker=self.broker, company=self.company, owner=self.owner
        )

    def test_detail_returns_full_submission(self):
        r = self.client.get(f"/api/submissions/{self.sub.pk}/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["id"], self.sub.pk)
        self.assertIn("contacts", r.data)
        self.assertIn("documents", r.data)
        self.assertIn("notes", r.data)

    def test_detail_includes_related_contacts(self):
        Contact.objects.create(
            submission=self.sub, name="Alice", role="CFO",
            email="alice@example.com", phone="555-0001",
        )
        r = self.client.get(f"/api/submissions/{self.sub.pk}/")
        self.assertEqual(len(r.data["contacts"]), 1)
        self.assertEqual(r.data["contacts"][0]["name"], "Alice")

    def test_detail_includes_related_documents(self):
        Document.objects.create(
            submission=self.sub, title="Deck", doc_type="Presentation",
            file_url="https://example.com/deck.pdf",
        )
        r = self.client.get(f"/api/submissions/{self.sub.pk}/")
        self.assertEqual(len(r.data["documents"]), 1)
        self.assertEqual(r.data["documents"][0]["title"], "Deck")

    def test_detail_includes_related_notes(self):
        Note.objects.create(submission=self.sub, author_name="Bob", body="Follow up needed.")
        r = self.client.get(f"/api/submissions/{self.sub.pk}/")
        self.assertEqual(len(r.data["notes"]), 1)
        self.assertEqual(r.data["notes"][0]["author_name"], "Bob")

    def test_detail_404_for_missing_submission(self):
        r = self.client.get("/api/submissions/99999/")
        self.assertEqual(r.status_code, 404)


# ---------------------------------------------------------------------------
# Broker list
# ---------------------------------------------------------------------------

class BrokerListTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_brokers_returns_flat_list(self):
        Broker.objects.create(name="Broker A", primary_contact_email="a@example.com")
        Broker.objects.create(name="Broker B", primary_contact_email="b@example.com")
        r = self.client.get("/api/brokers/")
        self.assertEqual(r.status_code, 200)
        # Must be a list, not a paginated envelope
        self.assertIsInstance(r.data, list)
        self.assertEqual(len(r.data), 2)

    def test_brokers_wire_format_is_camel_case(self):
        """Confirm the JSON response uses camelCase (from CamelCaseJSONRenderer)."""
        Broker.objects.create(name="Alpha", primary_contact_email="alpha@example.com")
        r = self.client.get("/api/brokers/")
        payload = r.json()  # rendered + parsed → camelCase
        self.assertIn("primaryContactEmail", payload[0])
        self.assertNotIn("primary_contact_email", payload[0])
