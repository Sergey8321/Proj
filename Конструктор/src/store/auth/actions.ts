import { createAsyncThunk } from '@reduxjs/toolkit';
import { setIsAuthChecked } from './authSlice';

export const checkToken = createAsyncThunk(
	'auth/checkToken',
	async (_, { dispatch }) => {
		const token = localStorage.getItem('access_token');
		dispatch(setIsAuthChecked(!!token));
	}
);
