'use client';

import { AppBar, Box, Toolbar, Typography } from '@mui/material';
import Link from 'next/link';

export default function NavBar() {
  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <Toolbar sx={{ minHeight: 56 }}>
        <Box
          component={Link}
          href="/submissions"
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25, textDecoration: 'none' }}
        >
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 800,
              color: '#fff',
              letterSpacing: '-0.05em',
              flexShrink: 0,
            }}
          >
            ST
          </Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#fff', letterSpacing: '-0.01em' }}>
            Submission Tracker
          </Typography>
        </Box>

        <Box flexGrow={1} />

        <Box
          sx={{
            px: 1.5,
            py: 0.5,
            borderRadius: '20px',
            bgcolor: 'rgba(255,255,255,0.12)',
            border: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 600, letterSpacing: '0.03em' }}>
            Apollo Brokers
          </Typography>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
