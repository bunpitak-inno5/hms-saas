import type { FC } from 'react';
import { useMemo, useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { HmsDashboardLayout } from '@/components/HmsDashboardLayout';
import { ReactRouterAppProvider } from '@toolpad/core/react-router';
import type { Session, Authentication } from '@toolpad/core/AppProvider';
import { SessionContext, AuthenticationContext } from '@toolpad/core/AppProvider';
import { Account, AccountPreview, AccountPopoverFooter, SignOutButton } from '@toolpad/core/Account';
import { SnackbarProvider } from 'notistack';
import { CssBaseline, ThemeProvider, MenuItem, ListItemIcon, ListItemText, Divider, Stack, Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { observer } from 'mobx-react-lite';
import PersonIcon from '@mui/icons-material/Person';
import { navigation, BRANDING } from '@constants/navigation';
import PageContent from '@/components/PageContent';
import { ScrollToTopOnNavigate } from '@/components/ScrollToTopOnNavigate';
import SidebarFooter from '@/components/SidebarFooter';
import { Theme } from '@/layout/Theme';
import authService from '@/features/auth/Services/authService';
import { filterNavigationByRole } from '@/utils/navigationFilter';
import ProtectedRoute from '@/components/auth/ProtectedRoute';

const App: FC = observer(() => {
  const navigate = useNavigate();
  const [versionUpdateOpen, setVersionUpdateOpen] = useState(false);
  const [serverVersion, setServerVersion] = useState<string | null>(null);

  useEffect(() => {
    const onVersionUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ serverVersion: string }>).detail;
      if (detail?.serverVersion) {
        setServerVersion(detail.serverVersion);
        setVersionUpdateOpen(true);
      }
    };
    window.addEventListener('app-version-update', onVersionUpdate);
    return () => window.removeEventListener('app-version-update', onVersionUpdate);
  }, []);

  // กรองเมนูตาม role ของ user ปัจจุบัน
  const filteredNavigation = useMemo(() => {
    return filterNavigationByRole(navigation, authService.user?.roleCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authService.user]);

  // Custom Account component with Edit Profile menu
  const CustomAccount = () => {
    const CustomPopoverContent = () => (
      <Stack sx={{ minWidth: 250 }}>
        <AccountPreview variant="expanded" />
        <Divider sx={{ my: 1 }} />
        <MenuItem
          onClick={() => navigate('/profile')}
          sx={{
            '&:hover': {
              bgcolor: 'primary.light',
              '& .MuiListItemIcon-root': {
                color: 'primary.main',
              },
            },
          }}
        >
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="แก้ไขโปรไฟล์"
            primaryTypographyProps={{
              fontSize: '0.95rem',
              fontWeight: 500,
            }}
          />
        </MenuItem>
        <Divider sx={{ my: 1 }} />
        <AccountPopoverFooter>
          <SignOutButton />
        </AccountPopoverFooter>
      </Stack>
    );

    // Return null if no user session
    if (!authService.user) return null;

    const session: Session = {
      user: {
        name: authService.userName,
        email: authService.user.email,
        image: undefined,
      },
    };

    const authentication: Authentication = {
      signIn: async () => {
        navigate('/login');
      },
      signOut: async () => {
        authService.logout();
        navigate('/login');
      },
    };

    return (
      <SessionContext.Provider value={session}>
        <AuthenticationContext.Provider value={authentication}>
          <Account
            slots={{
              popoverContent: CustomPopoverContent,
            }}
          />
        </AuthenticationContext.Provider>
      </SessionContext.Provider>
    );
  };

  return (
    <ThemeProvider theme={Theme} disableTransitionOnChange noSsr>
      <CssBaseline />
      <Dialog open={versionUpdateOpen} disableEscapeKeyDown>
        <DialogTitle>มีเวอร์ชันใหม่</DialogTitle>
        <DialogContent>
          <Typography>
            มีการอัปเดตเวอร์ชันใหม่ของระบบ (เวอร์ชัน {serverVersion ?? ''}) กรุณารีเฟรชหน้าจอเพื่อใช้งานเวอร์ชันล่าสุด
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => window.location.reload()}>
            รีเฟรช
          </Button>
        </DialogActions>
      </Dialog>
      <SnackbarProvider
        maxSnack={3}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        style={{ marginTop: '64px' }}
      >
        <ProtectedRoute>
          <ScrollToTopOnNavigate />
          <ReactRouterAppProvider
            navigation={filteredNavigation}
            branding={BRANDING}
            theme={Theme}
          >
            <HmsDashboardLayout
              slots={{
                toolbarAccount: CustomAccount,
                sidebarFooter: SidebarFooter,
              }}
              sx={{
                '& .MuiDrawer-paper': {
                  border: 'none !important',
                  borderRight: 'none !important',
                },
              }}
            >
              <PageContent>
                <Outlet />
              </PageContent>
            </HmsDashboardLayout>
          </ReactRouterAppProvider>
        </ProtectedRoute>
      </SnackbarProvider>
    </ThemeProvider>
  );
});

export default App;
