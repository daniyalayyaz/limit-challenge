'use client';

import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Link as MuiLink,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { useSubmissionDetail } from '@/lib/hooks/useSubmissions';
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  STATUS_LABELS,
  formatDate,
  formatRelativeDate,
} from '@/lib/submission-utils';
import { Contact, Document, NoteDetail } from '@/lib/types';

// Deterministic avatar color from a name string
const AVATAR_PALETTE = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];

function avatarColor(name: string) {
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[idx];
}

function Initials({ name, size = 38 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        bgcolor: avatarColor(name),
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size < 36 ? '0.65rem' : '0.75rem',
        fontWeight: 700,
        flexShrink: 0,
        letterSpacing: '0.04em',
      }}
    >
      {initials || '?'}
    </Box>
  );
}

function SectionCard({
  title,
  count,
  accentColor,
  children,
}: {
  title: string;
  count?: number;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <Card sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: '#FAFAFA',
        }}
      >
        <Box
          sx={{ width: 4, height: 18, borderRadius: 2, bgcolor: accentColor, flexShrink: 0 }}
        />
        <Typography variant="subtitle2" fontWeight={700}>
          {title}
        </Typography>
        {count !== undefined && count > 0 && (
          <Box
            sx={{
              ml: 0.5,
              px: 0.875,
              height: 18,
              borderRadius: '9px',
              bgcolor: `${accentColor}1a`,
              color: accentColor,
              display: 'inline-flex',
              alignItems: 'center',
              fontSize: '0.68rem',
              fontWeight: 700,
            }}
          >
            {count}
          </Box>
        )}
      </Box>
      <Box sx={{ p: 2.5 }}>{children}</Box>
    </Card>
  );
}

function MetaField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" fontWeight={600} display="block" sx={{ textTransform: 'uppercase', letterSpacing: '0.05em', mb: 0.25 }}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500}>{value || '—'}</Typography>
    </Box>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <Typography variant="body2" color="text.secondary" fontStyle="italic">
      {message}
    </Typography>
  );
}

function ContactItem({ contact, divider }: { contact: Contact; divider: boolean }) {
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
        <Initials name={contact.name} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="body2" fontWeight={600}>
              {contact.name}
            </Typography>
            {contact.role && (
              <Chip label={contact.role} size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
            )}
          </Box>
          <Box display="flex" gap={2} flexWrap="wrap" mt={0.25}>
            {contact.email && (
              <MuiLink href={`mailto:${contact.email}`} variant="caption" underline="hover">
                {contact.email}
              </MuiLink>
            )}
            {contact.phone && (
              <Typography variant="caption" color="text.secondary">
                {contact.phone}
              </Typography>
            )}
          </Box>
        </Box>
      </Box>
      {divider && <Divider />}
    </>
  );
}

function DocumentItem({ doc, divider }: { doc: Document; divider: boolean }) {
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '8px',
            bgcolor: '#dcfce7',
            color: '#16a34a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.9rem',
            flexShrink: 0,
          }}
        >
          📄
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            {doc.fileUrl ? (
              <MuiLink
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="body2"
                fontWeight={600}
                underline="hover"
              >
                {doc.title}
              </MuiLink>
            ) : (
              <Typography variant="body2" fontWeight={600}>
                {doc.title}
              </Typography>
            )}
            <Chip label={doc.docType} size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
          </Box>
          <Typography variant="caption" color="text.secondary">
            Uploaded {formatDate(doc.uploadedAt)}
          </Typography>
        </Box>
      </Box>
      {divider && <Divider />}
    </>
  );
}

function NoteCard({ note }: { note: NoteDetail }) {
  const accent = avatarColor(note.authorName);
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderLeft: '3px solid',
        borderLeftColor: accent,
      }}
    >
      <Box display="flex" alignItems="center" gap={1.25} mb={1}>
        <Initials name={note.authorName} size={30} />
        <Box flex={1}>
          <Typography variant="body2" fontWeight={700} lineHeight={1.2}>
            {note.authorName}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            title={formatDate(note.createdAt)}
          >
            {formatRelativeDate(note.createdAt)}
          </Typography>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, color: 'text.primary' }}>
        {note.body}
      </Typography>
    </Box>
  );
}

function DetailSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Skeleton variant="text" width={120} />
        <Skeleton variant="rounded" height={180} sx={{ borderRadius: 2 }} />
        <Skeleton variant="rounded" height={100} sx={{ borderRadius: 2 }} />
        <Skeleton variant="rounded" height={150} sx={{ borderRadius: 2 }} />
        <Skeleton variant="rounded" height={150} sx={{ borderRadius: 2 }} />
        <Skeleton variant="rounded" height={220} sx={{ borderRadius: 2 }} />
      </Stack>
    </Container>
  );
}

export default function SubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const submissionId = params?.id ?? '';
  const { data: submission, isLoading, isError, error } = useSubmissionDetail(submissionId);

  if (isLoading) return <DetailSkeleton />;

  if (isError) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <MuiLink component={Link} href="/submissions" underline="hover" variant="body2">
            ← Back to submissions
          </MuiLink>
          <Alert severity="error">
            {error instanceof Error ? error.message : 'Failed to load submission.'}
          </Alert>
        </Stack>
      </Container>
    );
  }

  if (!submission) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <MuiLink component={Link} href="/submissions" underline="hover" variant="body2">
            ← Back to submissions
          </MuiLink>
          <Alert severity="warning">Submission not found.</Alert>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <MuiLink component={Link} href="/submissions" underline="hover" variant="body2" sx={{ width: 'fit-content' }}>
          ← Back to submissions
        </MuiLink>

        {/* Header card */}
        <Card sx={{ overflow: 'hidden' }}>
          <Box
            sx={{
              background: 'linear-gradient(135deg, #312e81 0%, #4F46E5 60%, #818cf8 100%)',
              px: { xs: 2.5, sm: 3 },
              py: 2.5,
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
              <Box>
                <Typography variant="h5" sx={{ color: '#fff', mb: 0.5 }}>
                  {submission.company.legalName}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                  {submission.company.industry} · {submission.company.headquartersCity}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexShrink={0}>
                <Chip
                  label={STATUS_LABELS[submission.status]}
                  color={STATUS_COLORS[submission.status]}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label={submission.priority.charAt(0).toUpperCase() + submission.priority.slice(1)}
                  color={PRIORITY_COLORS[submission.priority]}
                  variant="outlined"
                  sx={{ fontWeight: 700, bgcolor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.3)', color: '#fff' }}
                />
              </Stack>
            </Box>
          </Box>

          <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Box display="flex" gap={{ xs: 3, sm: 5 }} flexWrap="wrap">
              <MetaField label="Broker" value={submission.broker.name} />
              <MetaField label="Owner" value={submission.owner.fullName} />
              <MetaField label="Created" value={formatDate(submission.createdAt)} />
              <MetaField label="Updated" value={formatDate(submission.updatedAt)} />
            </Box>
          </CardContent>
        </Card>

        {/* Summary */}
        <SectionCard title="Summary" accentColor="#4F46E5">
          {submission.summary ? (
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
              {submission.summary}
            </Typography>
          ) : (
            <EmptyState message="No summary provided." />
          )}
        </SectionCard>

        {/* Contacts */}
        <SectionCard title="Contacts" count={submission.contacts.length} accentColor="#6366f1">
          {submission.contacts.length === 0 ? (
            <EmptyState message="No contacts recorded." />
          ) : (
            <Stack divider={<Box />} spacing={0}>
              {submission.contacts.map((c, i) => (
                <ContactItem
                  key={c.id}
                  contact={c}
                  divider={i < submission.contacts.length - 1}
                />
              ))}
            </Stack>
          )}
        </SectionCard>

        {/* Documents */}
        <SectionCard title="Documents" count={submission.documents.length} accentColor="#16a34a">
          {submission.documents.length === 0 ? (
            <EmptyState message="No documents attached." />
          ) : (
            <Stack spacing={0}>
              {submission.documents.map((d, i) => (
                <DocumentItem
                  key={d.id}
                  doc={d}
                  divider={i < submission.documents.length - 1}
                />
              ))}
            </Stack>
          )}
        </SectionCard>

        {/* Notes */}
        <SectionCard title="Notes" count={submission.notes.length} accentColor="#d97706">
          {submission.notes.length === 0 ? (
            <EmptyState message="No notes yet." />
          ) : (
            <Stack spacing={1.5}>
              {submission.notes.map((n) => (
                <NoteCard key={n.id} note={n} />
              ))}
            </Stack>
          )}
        </SectionCard>
      </Stack>
    </Container>
  );
}
