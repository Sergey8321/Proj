import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../../api/apiClient';
import { extractErrorMessage } from '../../api/errorUtils';
import './adminPanelStyle.css';

interface User {
	id: number;
	fullName: string;
	role: number;
}

interface LogEntry {
	id: string;
	timestamp: string;
	employee: string;
	action: string;
}

const AdminPanel = () => {
	const [users, setUsers] = useState<User[]>([]);
	const [admin, setAdmin] = useState<User[]>([]);
	const [search, setSearch] = useState('');
	const [loading, setLoading] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);
	const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
	const [isModalOpenList, setIsModalOpenList] = useState<boolean>(false);
	const [isModalOpenChange, setisModalOpenChange] = useState<boolean>(false);
	const [selectedUser, setSelectedUser] = useState<User | null>(null);
	const [successMessage, setSuccessMessage] = useState<string | null>(null);
	const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
	const [userToDelete, setUserToDelete] = useState<User | null>(null);

	const roleLabels: { [key: number]: string } = {
		1: 'Admin',
		2: 'Creator',
		3: 'Respondent',
	};

	const getRoleLabel = (roleId: number): string => {
		return roleLabels[roleId] || 'Неизвестная роль';
	};

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);
				const usersRes = await apiClient.get<User[]>('/user/infoUser');
				const adminRes = await apiClient.get<User[]>('/user/infoAdmin');

				setUsers(usersRes.data);
				setAdmin(adminRes.data);
			} catch (err: unknown) {
				console.error('Ошибка загрузки данных:', err);
				setError(
					extractErrorMessage(
						err,
						'Не удалось загрузить данные. Проверьте подключение или права доступа.'
					)
				);
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, []);

	const filteredUsers = useMemo(
		() =>
			users.filter((user) =>
				user.fullName.toLowerCase().includes(search.toLowerCase())
			),
		[users, search]
	);
	const filteredAdmin = useMemo(
		() =>
			admin.filter((user) =>
				user.fullName.toLowerCase().includes(search.toLowerCase())
			),
		[admin, search]
	);

	const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const form = e.target as HTMLFormElement;
		const fullName = (form.fullName as HTMLInputElement).value.trim();
		const email = (form.email as HTMLInputElement).value.trim();
		const password = (form.password as HTMLInputElement).value;
		const confirmPassword = (form.confirmPassword as HTMLInputElement).value;

		setError('');
		setLoading(true);

		if (password !== confirmPassword) {
			setError('Пароли не совпадают.');
			setLoading(false);
			return;
		}

		try {
			await apiClient.post('/auth/register', {
				Username: fullName,
				Email: email,
				Password: password,
				AccessLevelId: 2,
			});

			setIsModalOpen(false);
			setError('');

			const res = await apiClient.get<User[]>('/user/infoUser');
			setUsers(res.data);

			setSuccessMessage('Пользователь успешно зарегистрирован');
			setTimeout(() => setSuccessMessage(null), 3000);
		} catch (err: unknown) {
			console.error('Ошибка регистрации:', err);
			const message = extractErrorMessage(
				err,
				'Ошибка регистрации. Проверьте данные или попробуйте позже.'
			);
			setError(message);
		} finally {
			setLoading(false);
		}
	};

	const handleChangeRole = async (newRoleId: number) => {
		if (!selectedUser) return;

		const roleName = roleLabels[newRoleId] || 'Неизвестная роль';

		try {
			await apiClient.put(`/user/${selectedUser.id}/role`, {
				Role: roleName,
			});

			setUsers((prev) =>
				prev.map((user) =>
					user.id === selectedUser.id ? { ...user, role: newRoleId } : user
				)
			);

			setSuccessMessage('Роль успешно изменена');
			setTimeout(() => setSuccessMessage(null), 3000);

			setisModalOpenChange(false);
			setSelectedUser(null);
		} catch (err: unknown) {
			console.error('Ошибка изменения роли:', err);
			setError(
				extractErrorMessage(err, 'Ошибка при изменении роли. Попробуйте позже.')
			);
			setisModalOpenChange(false);
			setSelectedUser(null);
		}
	};

	const handleDeleteUser = (user: User) => {
		setUserToDelete(user);
		setIsConfirmModalOpen(true);
	};

	if (loading) {
		return (
			<div className='loading-spinner-container'>
				<div className='loading-spinner'></div>
				<p>Загрузка данных...</p>
			</div>
		);
	}

	return (
		<div className='adminPanel-container'>
			{isModalOpenList && (
				<div
					className='modal-overlay'
					onClick={() => setIsModalOpenList(false)}>
					<div className='modal-content' onClick={(e) => e.stopPropagation()}>
						<h3>Список админов</h3>
						<table className='surveyAdmin-table'>
							<thead>
								<tr>
									<th>ID</th>
									<th>Фамилия И.О.</th>
								</tr>
							</thead>
							<tbody>
								{filteredAdmin.map((user) => (
									<tr key={user.id}>
										<td>{user.id}</td>
										<td>{user.fullName}</td>
									</tr>
								))}
							</tbody>
						</table>
						<div className='buttonAdminListContainer'>
							<button
								type='button'
								className='buttonAdminList'
								onClick={() => setIsModalOpenList(false)}>
								Закрыть
							</button>
						</div>
					</div>
				</div>
			)}

			{isModalOpen && (
				<div className='modal-overlay' onClick={() => setIsModalOpen(false)}>
					<div className='modal-content' onClick={(e) => e.stopPropagation()}>
						<form onSubmit={handleRegister}>
							<div className='form-group-modal'>
								<label>Имя пользователя</label>
								<input
									type='text'
									name='fullName'
									placeholder='Иванов И.И.'
									required
								/>
							</div>
							<div className='form-group-modal'>
								<label>Email</label>
								<input
									type='email'
									name='email'
									placeholder='example@mail.ru'
									required
								/>
							</div>
							<div className='form-group-modal'>
								<label>Пароль</label>
								<input type='password' name='password' required minLength={3} />
							</div>
							<div className='form-group-modal'>
								<label>Подтвердите пароль</label>
								<input
									type='password'
									name='confirmPassword'
									required
									minLength={3}
								/>
							</div>

							{error && <p className='error-message'>{error}</p>}

							<div className='modal-actions'>
								<button
									type='submit'
									className='buttonAdmin'
									disabled={loading}>
									{loading ? 'Регистрация...' : 'Зарегистрироваться'}
								</button>
								<button
									type='button'
									className='buttonAdmin buttonAdmin-secondary'
									onClick={() => setIsModalOpen(false)}>
									Отмена
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{isModalOpenChange && selectedUser && (
				<div
					className='modal-overlay'
					onClick={() => setisModalOpenChange(false)}>
					<div
						className='modal-content modal-content-small'
						onClick={(e) => e.stopPropagation()}>
						<h3>Изменить роль для {selectedUser.fullName}</h3>

						<div className='role-buttons'>
							{Object.entries(roleLabels).map(([roleId, roleName]) => {
								const id = Number(roleId);
								return (
									<button
										key={id}
										className={'buttonChangeRole'}
										onClick={() => handleChangeRole(id)}>
										{roleName}
									</button>
								);
							})}
						</div>

						<div className='modal-actions-spaced'>
							<button
								type='button'
								className='buttonAdmin buttonAdmin-secondary'
								onClick={() => setisModalOpenChange(false)}>
								Отмена
							</button>
						</div>
					</div>
				</div>
			)}
			{isConfirmModalOpen && userToDelete && (
				<div
					className='modal-overlay'
					onClick={() => setIsConfirmModalOpen(false)}>
					<div className='modal-content' onClick={(e) => e.stopPropagation()}>
						<h3>Подтвердите удаление</h3>
						<p>
							Вы действительно хотите удалить пользователя{' '}
							<strong>{userToDelete.fullName}</strong>?
						</p>
						<p className='text-muted-small'>Это действие нельзя отменить.</p>
						<div className='modal-actions modal-actions-spaced'>
							<button
								type='button'
								className='buttonAdmin buttonAdmin-danger'
								onClick={async () => {
									try {
										await apiClient.delete(`/auth/delete/${userToDelete.id}`);
										setUsers(users.filter((u) => u.id !== userToDelete.id));
										setSuccessMessage('Пользователь успешно удалён');
										setTimeout(() => setSuccessMessage(null), 3000);
									} catch (err: unknown) {
										const message = extractErrorMessage(
											err,
											'Ошибка удаления пользователя.'
										);
										setError(message);
									} finally {
										setIsConfirmModalOpen(false);
										setUserToDelete(null);
									}
								}}>
								Удалить
							</button>
							<button
								type='button'
								className='buttonAdmin buttonAdmin-secondary'
								onClick={() => {
									setIsConfirmModalOpen(false);
									setUserToDelete(null);
								}}>
								Отмена
							</button>
						</div>
					</div>
				</div>
			)}
			<div className='adminPanel-inner-container'>
				<div className='tableAdmin-container'>
					<h2 className='headingText'>Список пользователей</h2>
					<div className='filterAdminContainer'>
						<div className='filterAdmin'>
							<input
								type='text'
								placeholder='Поиск по ФИО'
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								className='inputSearch'
								aria-label='Поиск по ФИО'
							/>
							<button
								className='buttonAdmin'
								onClick={() => setIsModalOpen(true)}>
								Зарегистрировать
							</button>
							<button
								className='buttonAdmin'
								onClick={() => setIsModalOpenList(true)}>
								Список админов
							</button>
						</div>
					</div>

					{successMessage && (
						<div className='alert alert-success'>
							<span>{successMessage}</span>
							<span
								className='close-icon'
								onClick={() => setSuccessMessage(null)}
								aria-label='Закрыть'>
								x
							</span>
						</div>
					)}

					{error && (
						<div className='alert alert-danger'>
							<span>{error}</span>
							<span
								className='close-icon'
								onClick={() => setError(null)}
								aria-label='Закрыть'>
								x
							</span>
						</div>
					)}

					<table className='surveyAdmin-table'>
						<thead>
							<tr>
								<th>ID</th>
								<th>ФИО</th>
								<th>Роль</th>
								<th>Действие</th>
							</tr>
						</thead>
						<tbody>
							{filteredUsers.length > 0 ? (
								filteredUsers.map((user) => (
									<tr key={user.id}>
										<td>{user.id}</td>
										<td>{user.fullName}</td>
										<td>{getRoleLabel(user.role)}</td>
										<td>
											<div className='dropdown'>
												<button className='action-btn' aria-label='Действия'>
													⋯
												</button>
												<div className='dropdown-content'>
													<div className='context-button'>
														<button
															className='menu-item'
															onClick={() => {
																setSelectedUser(user);
																setisModalOpenChange(true);
															}}>
															Изменить роль
														</button>

														<button
															className='menu-item danger'
															onClick={() => handleDeleteUser(user)}>
															Удалить
														</button>
													</div>
												</div>
											</div>
										</td>
									</tr>
								))
							) : (
								<tr>
									<td colSpan={4} className='no-data'>
										Пользователи не найдены
									</td>
								</tr>
							)}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
};

export default AdminPanel;
