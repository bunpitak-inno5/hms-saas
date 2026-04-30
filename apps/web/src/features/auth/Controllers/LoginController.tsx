import type { FC } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import LoginView from '../Views/LoginView';
import authService from '../Services/authService';
import { parseLoginError, LoginErrorType } from '@utils/errorHandler';
import { damageItemsStore, roomTypesStore, usersStore } from '@/stores';
import { roomsController } from '../../FrontDesk/Controllers/RoomsController';
import { roomTypesService } from '@/features/Settings/Services/roomTypesService';
import { damageItemsService } from '@/features/Settings/Services/damageItemsService';
import { usersService } from '@/features/Settings/Services/usersService';

const LoginController: FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const handleSubmit = async () => {
    setError('');

    if (!email || !password) {
      setError('กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }

    try {
      await authService.login(email, password);
      enqueueSnackbar('เข้าสู่ระบบสำเร็จ', { variant: 'success' });
      await handleFetchAllMasterData();
      navigate('/dashboard');
    } catch (err) {
      const { type, message } = parseLoginError(err);

      // Set error message to display in the form
      setError(message);

      // Show snackbar with appropriate styling
      switch (type) {
        case LoginErrorType.INVALID_CREDENTIALS:
          enqueueSnackbar(message, {
            variant: 'error'
          });
          break;
        case LoginErrorType.USER_NOT_ACTIVE:
          enqueueSnackbar(message, {
            variant: 'warning',
          });
          break;
        case LoginErrorType.NETWORK_ERROR:
          enqueueSnackbar(message, {
            variant: 'error',

          });
          break;
        default:
          enqueueSnackbar(message, {
            variant: 'error',

          });
      }
    }
  };

  const handleFetchAllMasterData = async () => {
    try {

      const hotel = localStorage.getItem('hms_hotel');

      const hotelId = hotel ? JSON.parse(hotel).id : null;
      if (hotelId) {
        return await Promise.all([
          usersService.getAll().then(response => usersStore.setUsers(response.data)),
          // TODO : handle fetch products later
          // productsStore.loadAllProducts({}),
          roomsController.fetchRooms(),
          damageItemsService.getAll({ take: 1000 }).then(response => damageItemsStore.setDamageItems(response.data)),
          roomTypesService.getAll({ page: 1, take: 1000, isAll: false })
            .then(response => {
              roomTypesStore.setRoomTypes(response.data);
            })
        ]);
      }
    } catch (error) {
      console.error('Error fetching master data:', error);
    }
  };
  return (
    <LoginView
      email={email}
      password={password}
      error={error}
      isLoading={authService.isLoading}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
    />
  );
};

export default LoginController;
