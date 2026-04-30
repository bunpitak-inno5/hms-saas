import React from 'react';
import { Box } from '@mui/material';

interface PageContentProps {
    children: React.ReactNode;
}

const PageContent: React.FC<PageContentProps> = ({ children }) => {
    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 'none',
                bgcolor: 'background.default',
                minHeight: '100vh',
            }}
        >
            {children}
        </Box>
    );
};

export default PageContent;
