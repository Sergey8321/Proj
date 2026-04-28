import {
	Auth,
	Main,
	Pas,
	SurveyPage,
	Navbar,
	Account,
	Answers,
	Thanks,
	RepeatedResponse,
	Error404,
	Error500,
	AnalysisPage,
	AdminPanel,
	AccessDenied,
} from '../pages';
import { Routes, Route } from 'react-router-dom';

import { OnlyAdmin } from '../component/accessControl/onlyAdminAccess';
import { OnlyCreatorOrAdmin } from '../component/accessControl/onlyCreatorOrAdminAccess';
import { useAppDispatch } from '../store/store';
import { useEffect } from 'react';
import { checkToken } from '../store/auth/actions';
import { OnlyAuth } from '../component';
import { AuthProvider } from '../api/AuthContext';

export const App = () => {
	const dispatch = useAppDispatch();

	useEffect(() => {
		dispatch(checkToken());
	}, [dispatch]);

	return (
		<>
			<AuthProvider>
				<Navbar />
				<Routes>
					<Route path='/' element={<OnlyAuth component={<Main />} />} />
					<Route path='/auth' element={<Auth />} />
					<Route path='/resPassword' element={<Pas />} />
					<Route path='AccessDenied' element={<AccessDenied />} />
					<Route path='/Answers/:id' element={<Answers />} />
					<Route path='/Thanks' element={<Thanks />} />
					<Route path='/RepeatedResponse' element={<RepeatedResponse />} />

					<Route
						path='/SurveyPage'
						element={
							<OnlyCreatorOrAdmin>
								<SurveyPage />
							</OnlyCreatorOrAdmin>
						}
					/>
					<Route
						path='/Account'
						element={
							<OnlyCreatorOrAdmin>
								<Account />
							</OnlyCreatorOrAdmin>
						}
					/>
					<Route
						path='/Error500'
						element={
							<OnlyCreatorOrAdmin>
								<Error500 />
							</OnlyCreatorOrAdmin>
						}
					/>
					<Route
						path='/AnalysisPage/:id'
						element={
							<OnlyCreatorOrAdmin>
								<AnalysisPage />
							</OnlyCreatorOrAdmin>
						}
					/>
					<Route
						path='/edit-survey/:surveyId'
						element={
							<OnlyCreatorOrAdmin>
								<SurveyPage />
							</OnlyCreatorOrAdmin>
						}
					/>
					<Route
						path='/AdminPanel'
						element={
							<OnlyAdmin>
								<AdminPanel />
							</OnlyAdmin>
						}
					/>
					<Route path='*' element={<Error404 />} />
				</Routes>
			</AuthProvider>
		</>
	);
};
