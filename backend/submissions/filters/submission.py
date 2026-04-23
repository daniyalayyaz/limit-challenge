import django_filters
from django.db.models import Count, QuerySet

from submissions import models


class SubmissionFilterSet(django_filters.FilterSet):
    status = django_filters.CharFilter(field_name="status", lookup_expr="iexact")
    priority = django_filters.CharFilter(field_name="priority", lookup_expr="iexact")
    broker_id = django_filters.NumberFilter(field_name="broker__id")
    company_search = django_filters.CharFilter(
        field_name="company__legal_name", lookup_expr="icontains"
    )
    created_from = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    created_to = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")
    has_documents = django_filters.BooleanFilter(method="filter_has_documents")
    has_notes = django_filters.BooleanFilter(method="filter_has_notes")

    class Meta:
        model = models.Submission
        fields = [
            "status",
            "priority",
            "broker_id",
            "company_search",
            "created_from",
            "created_to",
            "has_documents",
            "has_notes",
        ]

    def filter_has_documents(self, queryset: QuerySet, name: str, value: bool) -> QuerySet:
        queryset = queryset.annotate(_doc_count=Count("documents", distinct=True))
        return queryset.filter(_doc_count__gt=0) if value else queryset.filter(_doc_count=0)

    def filter_has_notes(self, queryset: QuerySet, name: str, value: bool) -> QuerySet:
        queryset = queryset.annotate(_note_count=Count("notes", distinct=True))
        return queryset.filter(_note_count__gt=0) if value else queryset.filter(_note_count=0)
