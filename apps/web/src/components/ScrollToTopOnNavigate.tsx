import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Toolpad DashboardLayout scrolls the main column via <main sx={{ overflow: 'auto' }}>, not the window.
 * Reset scroll when the route changes so each menu opens at the top.
 */
export function ScrollToTopOnNavigate() {
    const { pathname, search } = useLocation();

    useLayoutEffect(() => {
        const main = document.querySelector('main');
        if (main instanceof HTMLElement) {
            main.scrollTop = 0;
        }
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
    }, [pathname, search]);

    return null;
}
