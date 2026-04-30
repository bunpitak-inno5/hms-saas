import type { FC } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Container,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Login as LoginIcon,
  Email,
  Lock,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useState } from 'react';

interface LoginViewProps {
  email: string;
  password: string;
  error: string;
  isLoading: boolean;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onSubmit: () => void;
}

const LoginView: FC<LoginViewProps> = observer(({
  email,
  password,
  error,
  isLoading,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading && email && password) {
      onSubmit();
    }
  };

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #6d9c70 0%, #527a55 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,

          opacity: 0.4,
        },
      }}
    >
      <Container maxWidth="sm" sx={{ position: 'relative', zIndex: 1 }}>
        {/* Login Card */}
        <Card
          elevation={0}
          sx={{
            boxShadow: 'none !important',
            border: 'none !important',
            borderRadius: '24px',
            overflow: 'hidden',
            backdropFilter: 'blur(10px)',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
          }}
        >
          <CardContent sx={{ p: 5 }}>
            {/* Header */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography
                variant="h3"
                component="h1"
                fontWeight="700"
                sx={{
                  background: 'linear-gradient(135deg, #6d9c70 0%, #527a55 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  mb: 2,
                  letterSpacing: '-0.5px',
                }}
              >
                Hotel Management
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
                เข้าสู่ระบบเพื่อดำเนินการต่อ
              </Typography>
            </Box>

            {error && (
              <Alert
                severity="error"
                sx={{
                  mb: 3,
                  borderRadius: '12px',
                  border: '1px solid',
                  borderColor: 'error.light',
                  bgcolor: 'rgba(211, 47, 47, 0.08)',
                }}
              >
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Box sx={{ mb: 3 }}>
                <Typography
                  variant="body2"
                  fontWeight="600"
                  sx={{ mb: 1.5, color: 'text.primary' }}
                >
                  อีเมล
                </Typography>
                <TextField
                  fullWidth
                  type="email"
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  placeholder="กรอกอีเมลของคุณ"
                  autoComplete="off"
                  autoFocus
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email sx={{ color: '#6d9c70', fontSize: 22 }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(109, 156, 112, 0.04)',
                      borderRadius: '12px',
                      transition: 'all 0.3s ease',
                      '& fieldset': {
                        borderColor: 'rgba(109, 156, 112, 0.2)',
                        borderWidth: '2px',
                      },
                      '&:hover fieldset': {
                        borderColor: 'rgba(109, 156, 112, 0.4)',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#6d9c70',
                      },
                      '&.Mui-focused': {
                        bgcolor: 'rgba(109, 156, 112, 0.08)',
                      },
                    },
                  }}
                />
              </Box>

              <Box sx={{ mb: 4 }}>
                <Typography
                  variant="body2"
                  fontWeight="600"
                  sx={{ mb: 1.5, color: 'text.primary' }}
                >
                  รหัสผ่าน
                </Typography>
                <TextField
                  fullWidth
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                  placeholder="กรอกรหัสผ่านของคุณ"
                  autoComplete="off"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock sx={{ color: '#6d9c70', fontSize: 22 }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(109, 156, 112, 0.04)',
                      borderRadius: '12px',
                      transition: 'all 0.3s ease',
                      '& fieldset': {
                        borderColor: 'rgba(109, 156, 112, 0.2)',
                        borderWidth: '2px',
                      },
                      '&:hover fieldset': {
                        borderColor: 'rgba(109, 156, 112, 0.4)',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#6d9c70',
                      },
                      '&.Mui-focused': {
                        bgcolor: 'rgba(109, 156, 112, 0.08)',
                      },
                    },
                  }}
                />
              </Box>

              <Button
                fullWidth
                variant="contained"
                size="large"
                type="submit"
                disabled={isLoading || !email || !password}
                sx={{
                  py: 1.75,
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  textTransform: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  background: 'linear-gradient(135deg, #6d9c70 0%, #527a55 100%)',
                  boxShadow: 'none',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #527a55 0%, #3d5a40 100%)',
                    color: '#fff',
                    boxShadow: 'none',
                    transform: 'translateY(-2px)',
                  },
                  '&:active': {
                    transform: 'translateY(0)',
                  },
                  '&:disabled': {
                    background: 'grey.300',
                    color: '#fff',
                    opacity: 0.6,
                    boxShadow: 'none',
                  },
                  '& .MuiCircularProgress-root': {
                    color: '#fff',
                  },
                  '& .MuiSvgIcon-root': {
                    color: '#fff',
                  },
                }}
              >
                {isLoading ? (
                  <>
                    <CircularProgress size={22} sx={{ mr: 1.5 }} />
                    กำลังเข้าสู่ระบบ...
                  </>
                ) : (
                  <>
                    <LoginIcon sx={{ mr: 1.5, fontSize: 24 }} />
                    เข้าสู่ระบบ
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              textShadow: '0 2px 4px rgba(0,0,0,0.1)',
              fontWeight: 500,
            }}
          >
            © {new Date().getFullYear()} ระบบจัดการโรงแรม v {__APP_VERSION__} • {__APP_AUTHOR__}
          </Typography>
        </Box>
      </Container>
    </Box >
  );
});

export default LoginView;
