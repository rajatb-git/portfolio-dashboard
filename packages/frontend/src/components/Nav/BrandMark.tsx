import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';

import { BRAND, RADIUS } from '@/components/ThemeRegistry/tokens';

/**
 * The product mark: a rounded gradient tile carrying a white trend line with an arrowhead.
 * `public/favicon.svg` is the same artwork — changing one requires changing
 * the other.
 */
export default function BrandMark({ size = 30, sx }: { size?: number; sx?: SxProps<Theme> }) {
  const glyph = size * 0.6;

  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: `${size >= 28 ? RADIUS.md : RADIUS.sm}px`,
        background: BRAND.gradient,
        boxShadow: BRAND.glow,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
        ...sx,
      }}
    >
      <Box
        component="svg"
        width={glyph}
        height={glyph}
        viewBox="0 0 22 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
        sx={{ display: 'block' }}
      >
        <path
          d="M2 16 L8 10 L12 14 L20 6 M14 6 H20 V12"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Box>
    </Box>
  );
}
