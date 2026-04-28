import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hook/useAuth';
import {
	getCurrentUser,
	uploadUserPhoto,
	getRoleFromToken,
} from '../../api/apiClient';
import { getApiBaseUrl } from '../../config/env';

import logo from './../../img/logo_checklist.png';
import ExitIcon from './../../img/navbar/ExitIcon.png';
import EditPencilIcon from './../../img/navbar/EditPencilIcon.png';

import './Navbar.css';

const Navbar = () => {
	const { logout } = useAuth();
	const [nickname, setNickname] = useState('Гость');
	const [email, setEmail] = useState('Гость@mail.ru');
	const [photo, setPhoto] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const role = getRoleFromToken();

	const navigate = useNavigate();
	const isAuthPage = window.location.pathname === '/auth';

	const loadUserData = async () => {
		try {
			const userData = await getCurrentUser();
			setNickname(userData.nick || 'Гость');
			setEmail(userData.email || 'Гость@mail.ru');
			setPhoto(userData.photoUrl ?? null);
		} catch (error) {
			console.error('Ошибка при загрузке пользователя:', error);
			setNickname('Гость');
			setEmail('Гость@mail.ru');
		}
	};

	useEffect(() => {
		if (!isAuthPage) {
			loadUserData();
		}
	}, [isAuthPage]);

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		try {
			const data = await uploadUserPhoto(file);
			setPhoto(data.photoUrl);
		} catch (error) {
			console.error('Ошибка загрузки фото:', error);
		} finally {
			if (fileInputRef.current) {
				fileInputRef.current.value = '';
			}
		}
	};

	const handleAvatarClick = () => {
		fileInputRef.current?.click();
	};

	const handleLogout = () => {
		logout();
		navigate('/auth');
	};

	const openAdminPanel = () => {
		navigate('/AdminPanel');
	};

	const getInitials = (fullName: string) => {
		if (!fullName) return '';

		const parts = fullName.trim().split(/\s+/);

		if (parts.length === 1) {
			return parts[0][0].toUpperCase();
		}

		return (parts[0][0] + parts[1][0]).toUpperCase();
	};

	const initials = getInitials(nickname);

	return (
		<nav className='nav'>
			<div className='container'>
				<div className='nav-row'>
					<img src={logo} alt='Project img' className='project_img' />

					{!isAuthPage && (
						<div className='email-nickname-Content'>
							{role === 'Admin' && (
								<button
									className='ButtonNavAdmin'
									type='button'
									onClick={openAdminPanel}>
									Админка
								</button>
							)}
							<div className='outerUserPicture'>
								<div className='innerUserPicture'>
									{photo ? (
										<img
											src={`${getApiBaseUrl()}${photo}`}
											alt='Avatar'
											className='imageUser'
										/>
									) : (
										initials
									)}
									<label
										className='link-button-nav'
										onClick={handleAvatarClick}>
										<img
											src={EditPencilIcon}
											alt='EditPencil'
											className='EditPencilIcon'
										/>
									</label>
								</div>
							</div>

							<input
								type='file'
								ref={fileInputRef}
								onChange={handleFileChange}
								accept='image/jpeg,image/png'
								className='hidden-file-input'
							/>

							<span
								className='NickAndEmail'
								onClick={() => navigate('/Account')}>
								<span className='nickNav'> {nickname} </span>
								<span className='emailNav'> {email} </span>
							</span>
							<div className='verticalLine'></div>
							<button className='ExitAccauntButton' onClick={handleLogout}>
								<img src={ExitIcon} alt='ExitIcon' className='ExitIcon' />
							</button>
						</div>
					)}
				</div>
			</div>
		</nav>
	);
};

export default Navbar;
