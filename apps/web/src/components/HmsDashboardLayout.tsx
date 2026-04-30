import type { ComponentProps } from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { DashboardLayout } from '@toolpad/core/DashboardLayout';

type Props = Omit<ComponentProps<typeof DashboardLayout>, 'disableCollapsibleSidebar'>;

/**
 * Under theme `md` (1200px): overlay drawer + dimmed backdrop (phone / tablet / iPad, any orientation).
 * From `md` up: default Toolpad — docked sidebar, mini expand/collapse, main content width follows.
 */
export function HmsDashboardLayout(props: Props) {
    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
    return <DashboardLayout {...props} disableCollapsibleSidebar={!isDesktop} />;
}
