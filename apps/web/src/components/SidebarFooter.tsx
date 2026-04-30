import type { FC } from 'react';
import { Typography, Box } from '@mui/material';

const SidebarFooter: FC = () => {
  return (
    <Box sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="caption" color="text.secondary">
        v {__APP_VERSION__}
      </Typography>
    </Box>
  );
};

export default SidebarFooter;
