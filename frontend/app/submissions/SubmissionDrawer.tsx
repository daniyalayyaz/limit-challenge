'use client';

import {
  Alert,
  Box,
  Chip,
  Divider,
  Drawer,
  Link as MuiLink,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';

import { useSubmissionDetail } from '@/lib/hooks/useSubmissions';
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  STATUS_LABELS,
  formatDate,
  formatRelativeDate,
} from '@/lib/submission-utils';
import { Contact, Document, NoteDetail } from '@/lib/types';

// ---------------------------------------------------------------------------
// Shared visual primitives
// ---------------------------------------------------------------------------

const AVATAR_PALETTE = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6'];

function avatarColor(name: string) {
  return AVATAR_PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_PALETTE.length];
}

function Initials({ name, size = 34 }: { name: string; size?: number }) {
  const initials = name.split(' ').slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
  return (
    <Box
      sx={{
        width: size, height: size, borderRadius: '50%',
        bgcolor: avatarColor(name), color: '#fff', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.04em',
      }}
    >
      {initials || '?'}
    </Box>
  );
}

function Section({
  title, count, accent, children,
}: {
  title: string; count?: number; accent: string; children: React.ReactNode;
}) {
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <Box sx={{ width: 4, height: 16, borderRadius: 1, bgcolor: accent, flexShrink: 0 }} />
        <Typography variant="subtitle2" fontWeight={700}>{title}</Typography>
        {count !== undefined && count > 0 && (
          <Box sx={{
            px: 0.875, height: 18, borderRadius: '9px',
            bgcolor: `${accent}20`, color: accent,
            display: 'inline-flex', alignItems: 'center',
            fontSize: '0.68rem', fontWeight: 700,
          }}>
            {count}
          </Box>
        )}
      </Box>
      {children}
    </Box>
  );
}

function Empty({ message }: { message: string }) {
  return (
    <Typography variant="body2" color="text.secondary" fontStyle="italic">{message}</Typography>
  );
}

function ContactRow({ contact, divider }: { contact: Contact; divider: boolean }) {
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
        <Initials name={contact.name} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            <Typography variant="body2" fontWeight={600}>{contact.name}</Typography>
            {contact.role && (
              <Chip label={contact.role} size="small" variant="outlined"
                sx={{ height: 18, fontSize: '0.65rem' }} />
            )}
          </Box>
          <Box display="flex" gap={2} flexWrap="wrap" mt={0.25}>
            {contact.email && (
              <MuiLink href={`mailto:${contact.email}`} variant="caption" underline="hover">
                {contact.email}
              </MuiLink>
            )}
            {contact.phone && (
              <Typography variant="caption" color="text.secondary">{contact.phone}</Typography>
            )}
          </Box>
        </Box>
      </Box>
      {divider && <Divider />}
    </>
  );
}

function DocumentRow({ doc, divider }: { doc: Document; divider: boolean }) {
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
        <Box sx={{
          width: 34, height: 34, borderRadius: '8px',
          bgcolor: '#dcfce7', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontSize: '0.85rem', flexShrink: 0,
        }}>
          📄
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            {doc.fileUrl ? (
              <MuiLink href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                variant="body2" fontWeight={600} underline="hover">
                {doc.title}
              </MuiLink>
            ) : (
              <Typography variant="body2" fontWeight={600}>{doc.title}</Typography>
            )}
            <Chip label={doc.docType} size="small" variant="outlined"
              sx={{ height: 18, fontSize: '0.65rem' }} />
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
    <Box sx={{
      p: 1.75, borderRadius: 2,
      border: '1px solid', borderColor: 'divider',
      borderLeft: '3px solid', borderLeftColor: accent,
    }}>
      <Box display="flex" alignItems="center" gap={1.25} mb={0.875}>
        <Initials name={note.authorName} size={28} />
        <Box flex={1}>
          <Typography variant="body2" fontWeight={700} lineHeight={1.2}>
            {note.authorName}
          </Typography>
          <Typography variant="caption" color="text.secondary" title={formatDate(note.createdAt)}>
            {formatRelativeDate(note.createdAt)}
          </Typography>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
        {note.body}
      </Typography>
    </Box>
  );
}

function DrawerSkeleton() {
  return (
    <Stack spacing={2} sx={{ p: 3 }}>
      <Skeleton variant="rounded" height={140} sx={{ borderRadius: 0 }} />
      <Skeleton variant="rounded" height={80} />
      <Skeleton variant="rounded" height={120} />
      <Skeleton variant="rounded" height={120} />
      <Skeleton variant="rounded" height={180} />
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Drawer
// ---------------------------------------------------------------------------

export default function SubmissionDrawer({
  submissionId,
  onClose,
}: {
  submissionId: string | null;
  onClose: () => void;
}) {
  const { data: sub, isLoading, isError, error } = useSubmissionDetail(submissionId ?? '');

  return (
    <Drawer
      anchor="right"
      open={!!submissionId}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100vw', sm: 560 },
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Gradient header */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #312e81 0%, #4F46E5 60%, #818cf8 100%)',
          px: 3, pt: 2.5, pb: 2.5, flexShrink: 0,
        }}
      >
        {/* Back button — mobile only (full-width drawer has no visible backdrop) */}
        <Box sx={{ display: { xs: 'flex', sm: 'none' }, mb: 1.5 }}>
          <Box
            component="button"
            onClick={onClose}
            sx={{
              display: 'flex', alignItems: 'center', gap: 0.5,
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px', color: 'rgba(255,255,255,0.9)',
              fontSize: '0.8rem', fontWeight: 600,
              px: 1.5, py: 0.75, cursor: 'pointer',
              '&:hover': { background: 'rgba(255,255,255,0.2)' },
            }}
          >
            ← Back to list
          </Box>
        </Box>

        {isLoading || !sub ? (
          <Stack spacing={1}>
            <Skeleton variant="text" width="60%" sx={{ bgcolor: 'rgba(255,255,255,0.15)' }} />
            <Skeleton variant="text" width="40%" sx={{ bgcolor: 'rgba(255,255,255,0.1)' }} />
          </Stack>
        ) : (
          <>
            <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={2} flexWrap="wrap">
              <Box>
                <Typography variant="h6" sx={{ color: '#fff', lineHeight: 1.2 }}>
                  {sub.company.legalName}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.65)', mt: 0.25 }}>
                  {sub.company.industry} · {sub.company.headquartersCity}
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.75} flexShrink={0}>
                <Chip
                  label={STATUS_LABELS[sub.status]}
                  color={STATUS_COLORS[sub.status]}
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label={sub.priority.charAt(0).toUpperCase() + sub.priority.slice(1)}
                  color={PRIORITY_COLORS[sub.priority]}
                  size="small"
                  variant="outlined"
                  sx={{
                    fontWeight: 700,
                    bgcolor: 'rgba(255,255,255,0.1)',
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: '#fff',
                  }}
                />
              </Stack>
            </Box>

            <Box display="flex" gap={3} flexWrap="wrap" mt={1.75}
              sx={{ borderTop: '1px solid rgba(255,255,255,0.12)', pt: 1.5 }}>
              {[
                ['Broker', sub.broker.name],
                ['Owner', sub.owner.fullName],
                ['Created', formatDate(sub.createdAt)],
              ].map(([label, value]) => (
                <Box key={label}>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', display: 'block', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.6rem' }}>
                    {label}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 500 }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </>
        )}
      </Box>

      {/* Scrollable body */}
      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2.5 }}>
        {isLoading && <DrawerSkeleton />}

        {isError && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {error instanceof Error ? error.message : 'Failed to load submission.'}
          </Alert>
        )}

        {sub && (
          <Stack spacing={3}>
            {/* Summary */}
            <Section title="Summary" accent="#4F46E5">
              {sub.summary ? (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                  {sub.summary}
                </Typography>
              ) : (
                <Empty message="No summary provided." />
              )}
            </Section>

            {/* Contacts */}
            <Section title="Contacts" count={sub.contacts.length} accent="#6366f1">
              {sub.contacts.length === 0 ? (
                <Empty message="No contacts recorded." />
              ) : (
                sub.contacts.map((c, i) => (
                  <ContactRow key={c.id} contact={c} divider={i < sub.contacts.length - 1} />
                ))
              )}
            </Section>

            {/* Documents */}
            <Section title="Documents" count={sub.documents.length} accent="#16a34a">
              {sub.documents.length === 0 ? (
                <Empty message="No documents attached." />
              ) : (
                sub.documents.map((d, i) => (
                  <DocumentRow key={d.id} doc={d} divider={i < sub.documents.length - 1} />
                ))
              )}
            </Section>

            {/* Notes */}
            <Section title="Notes" count={sub.notes.length} accent="#d97706">
              {sub.notes.length === 0 ? (
                <Empty message="No notes yet." />
              ) : (
                <Stack spacing={1.25}>
                  {sub.notes.map((n) => <NoteCard key={n.id} note={n} />)}
                </Stack>
              )}
            </Section>
          </Stack>
        )}
      </Box>
    </Drawer>
  );
}
