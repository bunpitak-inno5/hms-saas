import { createTheme } from '@mui/material';

const darkText = '#2c3e50';
const primary = '#6d9c70';
const secondary = '#e74c3c';

const Theme = createTheme({
    // Toolpad uses `md` for desktop vs mobile nav state (default 900px). At 1200px+ we keep
    // permanent sidebar + mini toggle; below that, overlay drawer (phone/tablet/iPad).
    breakpoints: {
        values: {
            xs: 0,
            sm: 600,
            md: 1200,
            lg: 1440,
            xl: 1536,
        },
    },
    cssVariables: {
        colorSchemeSelector: 'data-toolpad-color-scheme',
    },
    colorSchemes: {
        light: {
            palette: {
                mode: 'light',
                primary: {
                    main: primary,
                    light: '#8fb392',
                    dark: '#527a55',
                    contrastText: '#ffffff',
                },
                secondary: {
                    main: secondary,
                    light: '#ec7063',
                    dark: '#c0392b',
                    contrastText: '#ffffff',
                },
                success: {
                    main: '#27ae60',
                    light: '#58d68d',
                    dark: '#1e8449',
                },
                warning: {
                    main: '#f39c12',
                    light: '#f7dc6f',
                    dark: '#d68910',
                },
                error: {
                    main: secondary,
                    light: '#ec7063',
                },
                background: {
                    default: '#F5F6FA',
                    paper: '#FFFFFF',
                },
                text: {
                    primary: darkText,
                    secondary: '#7f8c8d',
                },
            },
        },
        dark: {
            palette: {
                mode: 'dark',
                primary: {
                    main: '#6d9c70',
                    light: '#8fb392',
                    dark: '#527a55',
                    contrastText: '#ffffff',
                },
                secondary: {
                    main: '#ec7063',
                    light: '#f1948a',
                    dark: '#e74c3c',
                    contrastText: '#ffffff',
                },
                success: {
                    main: '#58d68d',
                    light: '#7de3a8',
                    dark: '#27ae60',
                },
                warning: {
                    main: '#f7dc6f',
                    light: '#f9e79f',
                    dark: '#f39c12',
                },
                error: {
                    main: '#ec7063',
                    light: '#f1948a',
                },
                background: {
                    default: '#1a1a1a',
                    paper: '#2d2d2d',
                },
                text: {
                    primary: '#e0e0e0',
                    secondary: '#b0b0b0',
                },
            },
        },
    },
    components: {
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    borderRight: 'none',
                    border: 'none',
                    // Don't set color here, let it inherit from theme
                },
            },
        },
        MuiListItemButton: {
            styleOverrides: {
                root: ({ theme }) => {
                    const primaryColor = theme.vars 
                        ? `var(--mui-palette-primary-main)` 
                        : theme.palette.primary.main;
                    
                    return {
                        '&.Mui-selected': {
                            backgroundColor: primaryColor,
                            color: '#ffffff !important',
                            borderLeft: `4px solid ${primaryColor}`,
                            '& .MuiListItemIcon-root': {
                                color: '#ffffff !important',
                            },
                            '& .MuiListItemIcon-root svg': {
                                color: '#ffffff !important',
                            },
                            '& .MuiListItemText-root, & .MuiTypography-root': {
                                color: '#ffffff !important',
                                fontWeight: 600,
                            },
                            '&:hover': {
                                backgroundColor: primaryColor,
                            },
                        },
                        '&:not(.Mui-selected)': {
                            backgroundColor: 'transparent',
                            color: theme.vars 
                                ? `var(--mui-palette-text-primary)` 
                                : 'inherit',
                            '& .MuiListItemIcon-root': {
                                color: primaryColor,
                            },
                            '& .MuiListItemText-root': {
                                color: theme.vars 
                                    ? `var(--mui-palette-text-primary)` 
                                    : 'inherit',
                            },
                            '&:hover': {
                                backgroundColor: 'rgba(109, 156, 112, 0.08)',
                            },
                        },
                    };
                },
            },
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    background: `${primary} !important`,
                    color: '#ffffff !important',
                    boxShadow: 'none',
                    borderBottom: 'none',
                    '& .MuiToolbar-root': {
                        background: 'transparent',
                        color: '#ffffff !important',
                    },
                    '& .MuiIconButton-root': {
                        color: '#ffffff !important',
                        '&:hover': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1) !important',
                        },
                    },
                    '& .MuiTypography-root': {
                        color: '#ffffff !important',
                        fontWeight: 600,
                    },
                    '& .MuiAvatar-root': {
                        backgroundColor: 'rgba(255, 255, 255, 0.2) !important',
                        color: '#ffffff !important',
                    },
                    '& .MuiSvgIcon-root': {
                        color: '#ffffff !important',
                    },
                    '& button': {
                        color: '#ffffff !important',
                    },
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    fontWeight: 600,
                    textTransform: 'none',
                    borderRadius: 16,
                },
                contained: {
                    boxShadow: 'none',
                    '&:hover': {
                        boxShadow: 'none',
                    },
                    '&.MuiButton-containedPrimary': {
                        '&:hover': {
                            backgroundColor: '#527a55',
                        },
                    },
                    '&.MuiButton-containedSecondary': {
                        '&:hover': {
                            backgroundColor: '#c0392b',
                        },
                    },
                },
                outlined: {
                    borderColor: primary,
                    color: primary,
                    '&:hover': {
                        backgroundColor: 'rgba(109, 156, 112, 0.1)',
                        borderColor: primary,
                    },
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    boxShadow: 'none',
                    border: '1px solid',
                    borderColor: 'divider',
                    // Use theme radius consistently (shape.borderRadius)
                    borderRadius: 16,
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                },
            },
        },
    },
    shape: {
        borderRadius: 8,
    },
});

export default Theme;
export { Theme };
