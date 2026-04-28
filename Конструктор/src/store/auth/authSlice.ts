import { createSlice } from '@reduxjs/toolkit';

interface AuthState {
	isAuth: boolean;
	loading: boolean;
	error: string | null;
}
const initialState: AuthState = {
	isAuth: false,
	loading: false,
	error: null,
};

const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		setIsAuthChecked: (state, action: { payload: boolean }) => {
			state.isAuth = action.payload;
		},
	},
});

export const { setIsAuthChecked } = authSlice.actions;
export default authSlice.reducer;
