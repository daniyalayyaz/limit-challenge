'use client';

import { QueryKey, keepPreviousData, useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import {
  PaginatedResponse,
  SubmissionDetail,
  SubmissionListFilters,
  SubmissionListItem,
} from '@/lib/types';

const SUBMISSIONS_KEY = 'submissions';

async function fetchSubmissions(filters: SubmissionListFilters, page: number) {
  const { data } = await apiClient.get<PaginatedResponse<SubmissionListItem>>(
    '/submissions/',
    {
      params: {
        page,
        ...(filters.status && { status: filters.status }),
        ...(filters.priority && { priority: filters.priority }),
        ...(filters.brokerId && { broker_id: filters.brokerId }),
        ...(filters.companySearch && { company_search: filters.companySearch }),
        ...(filters.createdFrom && { created_from: filters.createdFrom }),
        ...(filters.createdTo && { created_to: filters.createdTo }),
        ...(filters.hasDocuments && { has_documents: filters.hasDocuments }),
        ...(filters.hasNotes && { has_notes: filters.hasNotes }),
      },
    },
  );
  return data;
}

async function fetchSubmissionDetail(id: string | number) {
  const { data } = await apiClient.get<SubmissionDetail>(`/submissions/${id}/`);
  return data;
}

export function useSubmissionsList(filters: SubmissionListFilters, page = 1) {
  return useQuery({
    queryKey: [SUBMISSIONS_KEY, filters, page] as QueryKey,
    queryFn: () => fetchSubmissions(filters, page),
    enabled: true,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useSubmissionDetail(id: string | number) {
  return useQuery({
    queryKey: [SUBMISSIONS_KEY, id],
    queryFn: () => fetchSubmissionDetail(id),
    enabled: !!id,
    staleTime: 60_000,
  });
}
