import React from 'react';
import { Backdrop, CircularProgress, Typography } from '@mui/material';

interface LoadingBackdropProps {
    open: boolean;
    message?: string;
}

const LoadingBackdrop: React.FC<LoadingBackdropProps> = ({ open, message = 'กำลังโหลด...' }) => {
    return (
        <Backdrop
            sx={{
                color: '#fff',
                zIndex: (theme) => theme.zIndex.drawer + 1,
                flexDirection: 'column',
                gap: 2
            }}
            open={open}
        >
            <CircularProgress color="inherit" />
            {message && (
                <Typography variant="h6" component="div">
                    {message}
                </Typography>
            )}
        </Backdrop>
    );
};

export default LoadingBackdrop;
