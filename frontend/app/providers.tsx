'use client';

import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { PropsWithChildren, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function useTheme() {
  return useMemo(
    () =>
      createTheme({
        palette: {
          primary: { main: '#4F46E5' },
          success: { main: '#16a34a' },
          warning: { main: '#d97706' },
          error: { main: '#dc2626' },
          info: { main: '#0284c7' },
          background: { default: '#F1F5F9', paper: '#FFFFFF' },
          divider: '#E2E8F0',
          text: {
            primary: '#0F172A',
            secondary: '#64748B',
          },
        },
        shape: { borderRadius: 10 },
        typography: {
          fontFamily: 'var(--font-geist-sans), Inter, system-ui, sans-serif',
          h4: { fontWeight: 700, letterSpacing: '-0.02em' },
          h5: { fontWeight: 700, letterSpacing: '-0.01em' },
          h6: { fontWeight: 600 },
          button: { textTransform: 'none', fontWeight: 600 },
        },
        components: {
          MuiCard: {
            defaultProps: { elevation: 0 },
            styleOverrides: {
              root: {
                border: '1px solid #E2E8F0',
                borderRadius: 12,
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: { fontWeight: 600, fontSize: '0.72rem' },
              sizeSmall: { height: 22, borderRadius: 6 },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: { borderRadius: 8, fontWeight: 600 },
              outlinedSizeMedium: { padding: '5px 14px' },
              outlinedSizeSmall: { padding: '3px 10px' },
            },
          },
          MuiTableCell: {
            styleOverrides: {
              root: { padding: '11px 16px' },
              head: { padding: '10px 16px' },
            },
          },
          MuiTableRow: {
            styleOverrides: {
              root: { transition: 'background-color 0.12s ease' },
            },
          },
          MuiSelect: {
            styleOverrides: {
              root: { borderRadius: 8 },
            },
          },
          MuiOutlinedInput: {
            styleOverrides: {
              root: { borderRadius: 8 },
            },
          },
          MuiAlert: {
            styleOverrides: {
              root: { borderRadius: 10 },
            },
          },
        },
      }),
    [],
  );
}

export default function Providers({ children }: PropsWithChildren) {
  const theme = useTheme();
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
