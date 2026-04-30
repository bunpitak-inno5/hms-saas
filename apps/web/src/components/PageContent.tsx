import { Box, Card, IconButton, Breadcrumbs, Typography } from '@mui/material';
import type { FC, ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ArrowCircleLeftIcon from '@mui/icons-material/ArrowCircleLeft';
import { navigation } from '@constants/navigation';

interface NavigationItem {
    segment: string;
    title: string;
    children?: Array<{ segment: string; title: string; }>;
}

const PageContent: FC<{ children: ReactNode; }> = ({ children }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const segments = location.pathname.split('/').filter(Boolean);

    const parentItem = navigation.find(
        (item: unknown): item is NavigationItem =>
            typeof item === 'object' &&
            item !== null &&
            'segment' in item &&
            (item as NavigationItem).segment === segments[0]
    );

    let childItem;
    if (parentItem?.children && segments.length > 1) {
        childItem = parentItem.children.find((child: { segment: string; title: string; }) => {
            return child.segment === segments[1] || child.segment.includes(segments[1]);
        });
    }

    const actionSegment = segments[segments.length - 1];
    const isActionPage = ['create', 'edit'].includes(actionSegment);

    // Handle special action segments (fallback title)
    if (!childItem && isActionPage) {
        childItem = {
            segment: actionSegment,
            title: actionSegment === 'create' ? 'สร้าง' : 'แก้ไข',
        };
    }

    const shouldShowBackButton = isActionPage;


    const handleBackClick = () => {
        if (isActionPage) {
            // create: /a/b/create -> /a/b
            // edit:   /a/b/:id/edit -> /a/b
            const backPath = actionSegment === 'edit'
                ? `/${segments.slice(0, -2).join('/')}`
                : `/${segments.slice(0, -1).join('/')}`;

            navigate(backPath);
            return;
        }

        if (segments.length > 1) {
            navigate(`/${parentItem?.segment}`);
        } else {
            navigate(-1);
        }
    };

    return (
        <Box
            sx={{
                px: { xs: 1.5, sm: 2, md: 3 },
                py: { xs: 2, sm: 2.5, md: 3 },
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'background.default',
                flexGrow: 1,
                minWidth: 0,
                minHeight: '100vh',
            }}
        >
            {segments[0] !== 'dashboard' && (
                <Card
                    sx={{
                        px: { xs: 2, md: 2 },
                        py: { xs: 1.5, md: 2 },
                        mb: { xs: 2, md: 2.5 },
                        display: 'flex',
                        alignItems: 'center',
                        border: 'none',
                    }}
                >
                    {shouldShowBackButton && (
                        <IconButton aria-label="back" onClick={handleBackClick} sx={{ mr: 2, p: 0 }}>
                            <ArrowCircleLeftIcon />
                        </IconButton>
                    )}

                    <Breadcrumbs separator="›" aria-label="breadcrumb">
                        <Typography fontWeight="bold" color="text.primary" sx={{ fontSize: { xs: '0.95rem', sm: '1rem' } }}>
                            {parentItem?.title || 'HMS'}
                        </Typography>
                        {childItem && (
                            <Typography color="text.secondary" sx={{ fontSize: { xs: '0.95rem', sm: '1rem' } }}>
                                {childItem.title}
                            </Typography>
                        )}
                    </Breadcrumbs>
                </Card>
            )}

            <Box sx={{ flexGrow: 1 }}>{children}</Box>
        </Box>
    );
};

export default PageContent;
