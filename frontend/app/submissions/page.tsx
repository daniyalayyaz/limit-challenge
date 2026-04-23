'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Card,
  Chip,
  Container,
  FormControl,
  Link as MuiLink,
  MenuItem,
  Pagination,
  Popover,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';

import SubmissionDrawer from './SubmissionDrawer';
import { useBrokerOptions } from '@/lib/hooks/useBrokerOptions';
import { useSubmissionsList } from '@/lib/hooks/useSubmissions';
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  STATUS_LABELS,
  formatDate,
} from '@/lib/submission-utils';
import { SubmissionListItem, SubmissionPriority, SubmissionStatus } from '@/lib/types';

const PAGE_SIZE = 10;

// ---------------------------------------------------------------------------
// Row-level components
// ---------------------------------------------------------------------------

function StatusChip({ status }: { status: SubmissionStatus }) {
  return <Chip label={STATUS_LABELS[status]} color={STATUS_COLORS[status]} size="small" />;
}

function PriorityChip({ priority }: { priority: SubmissionPriority }) {
  return (
    <Chip
      label={priority.charAt(0).toUpperCase() + priority.slice(1)}
      color={PRIORITY_COLORS[priority]}
      size="small"
      variant="outlined"
    />
  );
}

function CountBadge({ count, color = '#6366f1' }: { count: number; color?: string }) {
  if (count === 0) {
    return (
      <Typography variant="body2" color="text.disabled" align="center">
        —
      </Typography>
    );
  }
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 26,
        height: 22,
        borderRadius: '11px',
        bgcolor: `${color}18`,
        color,
        fontSize: '0.7rem',
        fontWeight: 700,
        px: 0.75,
      }}
    >
      {count}
    </Box>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <TableRow key={i}>
          {Array.from({ length: 8 }).map((_, j) => (
            <TableCell key={j}>
              <Skeleton variant="text" sx={{ borderRadius: 1 }} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function SubmissionRow({ row, onClick }: { row: SubmissionListItem; onClick: () => void }) {
  return (
    <TableRow
      hover
      sx={{
        cursor: 'pointer',
        '&:last-child td': { borderBottom: 0 },
        '&:hover': { bgcolor: '#F5F3FF' },
      }}
      onClick={onClick}
    >
      <TableCell sx={{ maxWidth: 260 }}>
        <Typography variant="body2" fontWeight={600}>
          {row.company.legalName}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {row.company.industry}
        </Typography>
        {row.latestNote && (
          <Tooltip
            title={`${row.latestNote.authorName}: ${row.latestNote.bodyPreview}`}
            placement="top-start"
          >
            <Typography
              variant="caption"
              color="text.disabled"
              noWrap
              sx={{ display: 'block', maxWidth: 240, mt: 0.25 }}
            >
              {row.latestNote.authorName}: {row.latestNote.bodyPreview}
            </Typography>
          </Tooltip>
        )}
      </TableCell>
      <TableCell>
        <Typography variant="body2">{row.broker.name}</Typography>
      </TableCell>
      <TableCell>
        <Typography variant="body2">{row.owner.fullName}</Typography>
      </TableCell>
      <TableCell>
        <StatusChip status={row.status} />
      </TableCell>
      <TableCell>
        <PriorityChip priority={row.priority} />
      </TableCell>
      <TableCell align="center">
        <CountBadge count={row.documentCount} color="#16a34a" />
      </TableCell>
      <TableCell align="center">
        <CountBadge count={row.noteCount} color="#d97706" />
      </TableCell>
      <TableCell>
        <Typography variant="body2" color="text.secondary" whiteSpace="nowrap">
          {formatDate(row.createdAt)}
        </Typography>
      </TableCell>
    </TableRow>
  );
}

// ---------------------------------------------------------------------------
// Column header components
// ---------------------------------------------------------------------------

function FilterHeaderCell({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: (e: React.MouseEvent<HTMLTableCellElement>) => void;
}) {
  return (
    <TableCell
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        bgcolor: active ? '#EEF2FF !important' : '#F8FAFC !important',
        transition: 'background-color 0.12s',
        '&:hover': {
          bgcolor: active ? '#E0E7FF !important' : '#EEF2FF !important',
        },
      }}
    >
      <Box display="flex" alignItems="center" gap={0.75}>
        <Typography
          component="span"
          sx={{
            fontWeight: 700,
            fontSize: '0.68rem',
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: active ? 'primary.main' : 'text.secondary',
          }}
        >
          {label}
        </Typography>
        <Box
          component="span"
          sx={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            bgcolor: active ? 'primary.main' : '#CBD5E1',
            flexShrink: 0,
            transition: 'background-color 0.12s',
          }}
        />
      </Box>
    </TableCell>
  );
}

function PlainHeaderCell({ label }: { label: string }) {
  return (
    <TableCell sx={{ bgcolor: '#F8FAFC !important', whiteSpace: 'nowrap' }}>
      <Typography
        component="span"
        sx={{
          fontWeight: 700,
          fontSize: '0.68rem',
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          color: 'text.secondary',
        }}
      >
        {label}
      </Typography>
    </TableCell>
  );
}

// ---------------------------------------------------------------------------
// Filter popover panel
// ---------------------------------------------------------------------------

function ColumnFilterPanel({
  title,
  active,
  onClear,
  children,
}: {
  title: string;
  active: boolean;
  onClear: () => void;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 220 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
        <Typography
          variant="caption"
          fontWeight={700}
          color="text.secondary"
          sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}
        >
          {title}
        </Typography>
        {active && (
          <MuiLink
            component="button"
            variant="caption"
            onClick={onClear}
            underline="hover"
            sx={{ color: 'error.main', fontWeight: 600 }}
          >
            Clear
          </MuiLink>
        )}
      </Box>
      {children}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Page skeleton
// ---------------------------------------------------------------------------

function PageSkeleton() {
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={100} sx={{ borderRadius: 3 }} />
        <Skeleton variant="rounded" height={500} />
      </Stack>
    </Container>
  );
}

// ---------------------------------------------------------------------------
// Main content
// ---------------------------------------------------------------------------

function SubmissionsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const status = (searchParams.get('status') as SubmissionStatus) || undefined;
  const priority = (searchParams.get('priority') as SubmissionPriority) || undefined;
  const brokerId = searchParams.get('broker_id') || undefined;
  const urlCompanySearch = searchParams.get('company_search') ?? '';
  const createdFrom = searchParams.get('created_from') || undefined;
  const createdTo = searchParams.get('created_to') || undefined;
  const hasDocuments = (searchParams.get('has_documents') as 'true' | 'false') || undefined;
  const hasNotes = (searchParams.get('has_notes') as 'true' | 'false') || undefined;
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));
  const selectedId = searchParams.get('id') || null;

  const [companyInput, setCompanyInput] = useState(urlCompanySearch);
  const prevUrlCompany = useRef(urlCompanySearch);
  const skipNextDebounce = useRef(true);

  const [filterAnchor, setFilterAnchor] = useState<HTMLElement | null>(null);
  const [openCol, setOpenCol] = useState<string | null>(null);

  useEffect(() => {
    if (prevUrlCompany.current !== urlCompanySearch) {
      prevUrlCompany.current = urlCompanySearch;
      skipNextDebounce.current = true;
      setCompanyInput(urlCompanySearch);
    }
  }, [urlCompanySearch]);

  useEffect(() => {
    if (skipNextDebounce.current) {
      skipNextDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (companyInput) {
        params.set('company_search', companyInput);
      } else {
        params.delete('company_search');
      }
      params.delete('page');
      prevUrlCompany.current = companyInput;
      router.replace(`/submissions?${params.toString()}`, { scroll: false });
    }, 400);
    return () => clearTimeout(timer);
  }, [companyInput, router]);

  function updateParam(key: string, value: string | undefined) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.replace(`/submissions?${params.toString()}`, { scroll: false });
  }

  function clearFilters() {
    skipNextDebounce.current = true;
    setCompanyInput('');
    router.replace('/submissions', { scroll: false });
  }

  function setDrawer(id: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (id) {
      params.set('id', id);
    } else {
      params.delete('id');
    }
    router.replace(`/submissions?${params.toString()}`, { scroll: false });
  }

  function handlePageChange(_: React.ChangeEvent<unknown>, newPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (newPage === 1) {
      params.delete('page');
    } else {
      params.set('page', String(newPage));
    }
    router.replace(`/submissions?${params.toString()}`, { scroll: false });
  }

  function openFilter(e: React.MouseEvent<HTMLTableCellElement>, col: string) {
    setFilterAnchor(e.currentTarget);
    setOpenCol(col);
  }

  function closeFilter() {
    setFilterAnchor(null);
    setOpenCol(null);
  }

  const filters = {
    status,
    priority,
    brokerId,
    companySearch: urlCompanySearch || undefined,
    createdFrom,
    createdTo,
    hasDocuments,
    hasNotes,
  };

  const { data, isLoading, isError, error, refetch } = useSubmissionsList(filters, page);
  const { data: brokers = [] } = useBrokerOptions();

  const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

  const activeChips = [
    status && {
      key: 'status',
      label: `Status: ${STATUS_LABELS[status]}`,
      onRemove: () => updateParam('status', undefined),
    },
    priority && {
      key: 'priority',
      label: `Priority: ${priority.charAt(0).toUpperCase() + priority.slice(1)}`,
      onRemove: () => updateParam('priority', undefined),
    },
    brokerId && {
      key: 'broker_id',
      label: `Broker: ${brokers.find((b) => String(b.id) === brokerId)?.name ?? brokerId}`,
      onRemove: () => updateParam('broker_id', undefined),
    },
    urlCompanySearch && {
      key: 'company_search',
      label: `"${urlCompanySearch}"`,
      onRemove: () => {
        skipNextDebounce.current = true;
        setCompanyInput('');
        updateParam('company_search', undefined);
      },
    },
    createdFrom && {
      key: 'created_from',
      label: `From ${createdFrom}`,
      onRemove: () => updateParam('created_from', undefined),
    },
    createdTo && {
      key: 'created_to',
      label: `To ${createdTo}`,
      onRemove: () => updateParam('created_to', undefined),
    },
    hasDocuments && {
      key: 'has_documents',
      label: hasDocuments === 'true' ? 'Has documents' : 'No documents',
      onRemove: () => updateParam('has_documents', undefined),
    },
    hasNotes && {
      key: 'has_notes',
      label: hasNotes === 'true' ? 'Has notes' : 'No notes',
      onRemove: () => updateParam('has_notes', undefined),
    },
  ].filter((x): x is { key: string; label: string; onRemove: () => void } => Boolean(x));

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 4 }, height: { sm: 'calc(100vh - 56px)' }, display: { sm: 'flex' }, flexDirection: 'column' }}>
      <Stack spacing={2.5} sx={{ flex: { sm: 1 }, minHeight: { sm: 0 } }}>
        {/* Hero header */}
        <Box
          sx={{
            background: 'linear-gradient(135deg, #312e81 0%, #4F46E5 60%, #818cf8 100%)',
            borderRadius: 3,
            p: { xs: 2.5, sm: 3.5 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h4" sx={{ color: '#fff', mb: 0.25 }}>
              Submissions
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.65)' }}>
              Click any column header to filter · Click a row to view details
            </Typography>
          </Box>
          {data && (
            <Box
              sx={{
                textAlign: 'center',
                bgcolor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 2,
                px: 2.5,
                py: 1.25,
              }}
            >
              <Typography variant="h5" sx={{ color: '#fff', lineHeight: 1 }}>
                {data.count}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                result{data.count !== 1 ? 's' : ''}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Active filter chips */}
        {activeChips.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
            {activeChips.map((chip) => (
              <Chip
                key={chip.key}
                label={chip.label}
                onDelete={chip.onRemove}
                size="small"
                color="primary"
                variant="filled"
                sx={{ fontWeight: 600 }}
              />
            ))}
            <Chip
              label="Clear all"
              onClick={clearFilters}
              size="small"
              variant="outlined"
              sx={{ color: 'text.secondary' }}
            />
          </Box>
        )}

        {/* Error banner */}
        {isError && (
          <Alert
            severity="error"
            action={
              <Box
                component="button"
                onClick={() => refetch()}
                sx={{
                  cursor: 'pointer',
                  border: 'none',
                  background: 'none',
                  color: 'inherit',
                  textDecoration: 'underline',
                  fontSize: 'inherit',
                }}
              >
                Retry
              </Box>
            }
          >
            Failed to load submissions.{' '}
            {error instanceof Error ? error.message : String(error)}
          </Alert>
        )}

        {/* Table */}
        <Card sx={{ flex: { sm: 1 }, minHeight: { sm: 0 }, display: 'flex', flexDirection: 'column' }}>
          <TableContainer sx={{ flex: { sm: 1 }, minHeight: 0, maxHeight: { xs: 480, sm: 'none' } }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow sx={{ '& th': { borderBottom: '2px solid #E2E8F0' } }}>
                  <FilterHeaderCell
                    label="Company"
                    active={!!urlCompanySearch}
                    onClick={(e) => openFilter(e, 'company')}
                  />
                  <FilterHeaderCell
                    label="Broker"
                    active={!!brokerId}
                    onClick={(e) => openFilter(e, 'broker')}
                  />
                  <PlainHeaderCell label="Owner" />
                  <FilterHeaderCell
                    label="Status"
                    active={!!status}
                    onClick={(e) => openFilter(e, 'status')}
                  />
                  <FilterHeaderCell
                    label="Priority"
                    active={!!priority}
                    onClick={(e) => openFilter(e, 'priority')}
                  />
                  <FilterHeaderCell
                    label="Docs"
                    active={!!hasDocuments}
                    onClick={(e) => openFilter(e, 'docs')}
                  />
                  <FilterHeaderCell
                    label="Notes"
                    active={!!hasNotes}
                    onClick={(e) => openFilter(e, 'notes')}
                  />
                  <FilterHeaderCell
                    label="Created"
                    active={!!createdFrom || !!createdTo}
                    onClick={(e) => openFilter(e, 'created')}
                  />
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading ? (
                  <SkeletonRows />
                ) : data?.results.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 10, borderBottom: 0 }}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          bgcolor: '#F1F5F9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          mx: 'auto',
                          mb: 1.5,
                          fontSize: '1.5rem',
                        }}
                      >
                        🔍
                      </Box>
                      <Typography variant="body1" fontWeight={600}>
                        No submissions found
                      </Typography>
                      {activeChips.length > 0 && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          Try adjusting or{' '}
                          <Box
                            component="button"
                            onClick={clearFilters}
                            sx={{
                              cursor: 'pointer',
                              border: 'none',
                              background: 'none',
                              color: 'primary.main',
                              p: 0,
                              textDecoration: 'underline',
                              fontSize: 'inherit',
                            }}
                          >
                            clearing your filters
                          </Box>
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.results.map((row) => (
                    <SubmissionRow
                      key={row.id}
                      row={row}
                      onClick={() => setDrawer(String(row.id))}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {totalPages > 1 && (
            <Box
              display="flex"
              justifyContent="center"
              p={2}
              sx={{ borderTop: '1px solid #E2E8F0', flexShrink: 0 }}
            >
              <Pagination
                count={totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                shape="rounded"
              />
            </Box>
          )}
        </Card>
      </Stack>

      <SubmissionDrawer submissionId={selectedId} onClose={() => setDrawer(null)} />

      {/* Column filter popover */}
      <Popover
        open={Boolean(filterAnchor)}
        anchorEl={filterAnchor}
        onClose={closeFilter}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{
          sx: {
            p: 2,
            borderRadius: 2,
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            border: '1px solid #E2E8F0',
          },
        }}
      >
        {openCol === 'company' && (
          <ColumnFilterPanel
            title="Company"
            active={!!urlCompanySearch}
            onClear={() => {
              skipNextDebounce.current = true;
              setCompanyInput('');
              updateParam('company_search', undefined);
              closeFilter();
            }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Search by company name…"
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
              autoFocus
            />
          </ColumnFilterPanel>
        )}

        {openCol === 'broker' && (
          <ColumnFilterPanel
            title="Broker"
            active={!!brokerId}
            onClear={() => { updateParam('broker_id', undefined); closeFilter(); }}
          >
            <FormControl size="small" fullWidth>
              <Select
                value={brokerId ?? ''}
                onChange={(e) => { updateParam('broker_id', e.target.value || undefined); closeFilter(); }}
                displayEmpty
              >
                <MenuItem value="">All brokers</MenuItem>
                {brokers.map((b) => (
                  <MenuItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </ColumnFilterPanel>
        )}

        {openCol === 'status' && (
          <ColumnFilterPanel
            title="Status"
            active={!!status}
            onClear={() => { updateParam('status', undefined); closeFilter(); }}
          >
            <FormControl size="small" fullWidth>
              <Select
                value={status ?? ''}
                onChange={(e) => { updateParam('status', e.target.value || undefined); closeFilter(); }}
                displayEmpty
              >
                <MenuItem value="">All statuses</MenuItem>
                <MenuItem value="new">New</MenuItem>
                <MenuItem value="in_review">In Review</MenuItem>
                <MenuItem value="closed">Closed</MenuItem>
                <MenuItem value="lost">Lost</MenuItem>
              </Select>
            </FormControl>
          </ColumnFilterPanel>
        )}

        {openCol === 'priority' && (
          <ColumnFilterPanel
            title="Priority"
            active={!!priority}
            onClear={() => { updateParam('priority', undefined); closeFilter(); }}
          >
            <FormControl size="small" fullWidth>
              <Select
                value={priority ?? ''}
                onChange={(e) => { updateParam('priority', e.target.value || undefined); closeFilter(); }}
                displayEmpty
              >
                <MenuItem value="">All priorities</MenuItem>
                <MenuItem value="high">High</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="low">Low</MenuItem>
              </Select>
            </FormControl>
          </ColumnFilterPanel>
        )}

        {openCol === 'docs' && (
          <ColumnFilterPanel
            title="Documents"
            active={!!hasDocuments}
            onClear={() => { updateParam('has_documents', undefined); closeFilter(); }}
          >
            <FormControl size="small" fullWidth>
              <Select
                value={hasDocuments ?? ''}
                onChange={(e) => { updateParam('has_documents', e.target.value || undefined); closeFilter(); }}
                displayEmpty
              >
                <MenuItem value="">Any</MenuItem>
                <MenuItem value="true">Has documents</MenuItem>
                <MenuItem value="false">No documents</MenuItem>
              </Select>
            </FormControl>
          </ColumnFilterPanel>
        )}

        {openCol === 'notes' && (
          <ColumnFilterPanel
            title="Notes"
            active={!!hasNotes}
            onClear={() => { updateParam('has_notes', undefined); closeFilter(); }}
          >
            <FormControl size="small" fullWidth>
              <Select
                value={hasNotes ?? ''}
                onChange={(e) => { updateParam('has_notes', e.target.value || undefined); closeFilter(); }}
                displayEmpty
              >
                <MenuItem value="">Any</MenuItem>
                <MenuItem value="true">Has notes</MenuItem>
                <MenuItem value="false">No notes</MenuItem>
              </Select>
            </FormControl>
          </ColumnFilterPanel>
        )}

        {openCol === 'created' && (
          <ColumnFilterPanel
            title="Created"
            active={!!createdFrom || !!createdTo}
            onClear={() => {
              updateParam('created_from', undefined);
              updateParam('created_to', undefined);
              closeFilter();
            }}
          >
            <Stack spacing={1.5}>
              <TextField
                size="small"
                label="From"
                type="date"
                fullWidth
                value={createdFrom ?? ''}
                onChange={(e) => updateParam('created_from', e.target.value || undefined)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                size="small"
                label="To"
                type="date"
                fullWidth
                value={createdTo ?? ''}
                onChange={(e) => updateParam('created_to', e.target.value || undefined)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
          </ColumnFilterPanel>
        )}
      </Popover>
    </Container>
  );
}

export default function SubmissionsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubmissionsContent />
    </Suspense>
  );
}
