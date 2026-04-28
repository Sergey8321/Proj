import React, { useState, useEffect, FC, useMemo } from 'react';
import './Account.css';
import { useNavigate } from 'react-router-dom';
import apiClient, { getUserSurveys, getCurrentUser } from '../../api/apiClient';
import ArrowDropDownFilled from '../../img/Account/ArrowDropDownFilled.png';
import DeleteFilled from '../../img/Account/DeleteFilled.png';
import LinkIcon from '../../img/Account/LinkIcon.png';
import LockFilled from '../../img/Account/LockFilled.png';
import BookIcon from '../../img/Account/BookIcon.png';
import ModalLink from '../../component/modal/modalLink/modalLink';
import ModalDelete from '../../component/modal/modalDeleteConfirm/modalDelete';

import Star from './Star';
import { useDeleteSurvey } from '../../hook/useDelete';

interface ApiSurvey {
	id: number | string;
	title: string;
	isPublished: boolean;
	createdAt: string;
	link?: string;
	isFavorite?: boolean;
}

interface Survey {
	id: string;
	title: string;
	link: string;
	isPublished: boolean;
	isClosed: boolean;
	createdAt: string;
	isFavorite: boolean;
}

const AccountPage: FC = () => {
	const [surveys, setSurveys] = useState<Survey[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [search, setSearch] = useState('');
	const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
	const [currentLink, setCurrentLink] = useState<string | null>(null);
	const [statusFilter, setStatusFilter] = useState<
		'all' | 'published' | 'draft' | 'favorite'
	>('all');

	const [currentDelete, setCurrentDelete] = useState<{
		id: string;
		title: string;
	} | null>(null);
	const [isModalOpenDelete, setIsModalOpenDelete] = useState<boolean>(false);

	const { deleteSurvey } = useDeleteSurvey((id) => {
		setSurveys((prev) => prev.filter((survey) => survey.id !== id));
	});

	const navigate = useNavigate();

	useEffect(() => {
		const fetchSurveys = async (): Promise<void> => {
			try {
				const apiSurveys: ApiSurvey[] = await getUserSurveys();
				const mappedSurveys: Survey[] = apiSurveys.map((s) => ({
					id: String(s.id),
					title: s.title,
					link: s.link || `/survey/${s.id}`,
					isPublished: s.isPublished,
					isClosed: !s.isPublished,
					createdAt: s.createdAt,
					isFavorite: s.isFavorite || false,
				}));
				setSurveys(mappedSurveys);
			} catch (error: any) {
				console.error(
					'Не удалось загрузить анкеты:',
					error.response?.data || error.message
				);
			}
		};

		const fetchUserData = async (): Promise<void> => {
			try {
				await getCurrentUser();
			} catch (error: unknown) {
				const message = error instanceof Error ? error.message : String(error);
				console.error('Ошибка при загрузке данных пользователя:', message);
			} finally {
				setLoading(false);
			}
		};

		fetchSurveys();
		fetchUserData();
	}, []);

	const formatDate = (dateString: string) => {
		const date = new Date(dateString);
		if (isNaN(date.getTime())) return '-';
		return new Intl.DateTimeFormat('ru-RU', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		}).format(date);
	};

	const filteredSurveys = useMemo(() => {
		return surveys
			.filter((survey) =>
				survey.title.toLowerCase().includes(search.toLowerCase())
			)
			.filter((survey) => {
				switch (statusFilter) {
					case 'published':
						return survey.isPublished;
					case 'draft':
						return !survey.isPublished;
					case 'favorite':
						return survey.isFavorite;
					default:
						return true;
				}
			});
	}, [surveys, search, statusFilter]);

	const openModal = (link: string | null) => {
		setCurrentLink(link);
		setIsModalOpen(true);
	};

	const openModalDelete = (id: string | null, title = '') => {
		setCurrentDelete(id ? { id, title } : null);
		setIsModalOpenDelete(true);
	};

	if (loading) {
		return (
			<div className='loading-spinner-container'>
				<div className='loading-spinner'></div>
				<p>Загрузка данных...</p>
			</div>
		);
	}

	const handleTogglePublish = async (
		id: string,
		currentStatus: boolean
	): Promise<void> => {
		try {
			await apiClient.put(`/questionnaire/${id}/status`, {
				IsPublished: !currentStatus,
			});
			setSurveys((prevSurveys) =>
				prevSurveys.map((s) =>
					s.id === id ? { ...s, isPublished: !currentStatus } : s
				)
			);
		} catch (error: any) {
			console.error(
				'Ошибка при изменении статуса анкеты:',
				error.response?.data || error.message
			);
			alert('Не удалось изменить статус анкеты.');
		}
	};

	const handleToggleFavorite = async (
		id: string,
		currentFavorite: boolean
	): Promise<void> => {
		try {
			await apiClient.put(`/questionnaire/${id}/favorite`, {
				isFavorite: !currentFavorite,
			});
			setSurveys((prev) =>
				prev.map((s) =>
					s.id === id ? { ...s, isFavorite: !currentFavorite } : s
				)
			);
		} catch (error: any) {
			console.error(
				'Ошибка при изменении избранных анкет',
				error.response?.data || error.message
			);
		}
	};

	return (
		<div className='list-ancet'>
			<div className='ac-page'>
				{surveys.length !== 0 && (
					<div>
						<button
							className='ButtonCreateQuest'
							onClick={() => navigate('/surveyPage')}>
							Создать анкету
						</button>

						<div className='filter-container'>
							<input
								type='text'
								placeholder='Поиск по названию'
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								aria-label='Поиск по названию анкеты'
							/>
							<div className='dropdown account-filter-dropdown'>
								<button
									className='dropbtn'
									onClick={(e) => e.stopPropagation()}>
									{statusFilter === 'published'
										? 'Опубликованные'
										: statusFilter === 'draft'
										? 'Неопубликованные'
										: 'Все анкеты'}
									<img
										src={ArrowDropDownFilled}
										alt='dropdown'
										className='ArrowDropDownFilledIcon'
									/>
								</button>
								<div className='dropdown-content'>
									<a
										href='#'
										onClick={(e) => {
											e.preventDefault();
											setStatusFilter('all');
										}}>
										Все анкеты
									</a>
									<a
										href='#'
										onClick={(e) => {
											e.preventDefault();
											setStatusFilter('published');
										}}>
										Опубликованные
									</a>
									<a
										href='#'
										onClick={(e) => {
											e.preventDefault();
											setStatusFilter('draft');
										}}>
										Неопубликованные
									</a>
								</div>
							</div>
							<button
								type='button'
								className='StarButton'
								onClick={() => {
									setStatusFilter((prev) =>
										prev === 'favorite' ? 'all' : 'favorite'
									);
									setSearch('');
								}}>
								<Star
									isFilled={statusFilter === 'favorite'}
									onToggle={() => {}}
								/>
							</button>
						</div>

						<div className='underFilter-container'>
							{search ? (
								<>
									Найдено {filteredSurveys.length} анкет по запросу "{search}"
								</>
							) : (
								<>
									{statusFilter === 'published' &&
										'Найдено опубликованных анкет: '}
									{statusFilter === 'draft' &&
										'Найдено неопубликованных анкет: '}
									{statusFilter === 'favorite' && 'Найдено избранных анкет: '}
									{statusFilter === 'all' && 'Найдено анкет: '}
									{filteredSurveys.length}
								</>
							)}
							{(search || statusFilter !== 'all') && (
								<button
									className='throwFilter'
									onClick={() => {
										setSearch('');
										setStatusFilter('all');
									}}>
									Сбросить фильтр
								</button>
							)}
						</div>
					</div>
				)}
				{filteredSurveys.length === 0 ? (
					surveys.length === 0 ? (
						<div className='lackOfQuestionnaires'>
							<div className='lackOfQuestionnaires-inner'>
								<img src={BookIcon} alt='Нет анкет' className='BookIcon-icon' />
								<div className='lackOfQuestionnaires-text'>У вас нет анкет</div>
								<button
									className='lackOfQuestionnaires-button'
									onClick={() => navigate('/surveyPage')}>
									Создать анкету
								</button>
							</div>
						</div>
					) : (
						<div className='lackOfQuestionnaires'>
							<div className='lackOfQuestionnaires-text'>
								{search ? (
									<>Ничего не найдено по запросу: "{search}"</>
								) : (
									<>
										{statusFilter === 'published' &&
											'Опубликованных анкет нет '}
										{statusFilter === 'draft' && 'Неопубликованных анкет нет '}
										{statusFilter === 'favorite' && 'Избранных анкет нет '}
									</>
								)}
							</div>
						</div>
					)
				) : (
					<div className='table-container'>
						<table className='survey-table'>
							<thead>
								<tr>
									<th>Название</th>
									<th>Статус</th>
									<th>Дата</th>
									<th></th>
									<th></th>
								</tr>
							</thead>
							<tbody>
								{filteredSurveys.map((survey) => (
									<tr key={survey.id}>
										<td className='nameQuest'>
											<div className='title-wrapper'>
												<div
													className='survey-title-name'
													title={survey.title}
													onClick={() =>
														navigate(`/AnalysisPage/${survey.id}`, {
															state: {
																link: survey.link,
															},
														})
													}>
													{survey.title}
												</div>
											</div>
										</td>
										<td className='status-badge-container'>
											<span
												className={`status-badge ${
													survey.isPublished
														? 'status-badge-published'
														: 'status-badge-draft'
												}`}>
												{!survey.isPublished
													? 'Не опубликована'
													: 'Опубликована'}
											</span>
										</td>
										<td> {formatDate(survey.createdAt)} </td>
										<td>
											<Star
												isFilled={survey.isFavorite}
												onToggle={() =>
													handleToggleFavorite(survey.id, survey.isFavorite)
												}
											/>
										</td>
										<td>
											<div className='dropdown'>
												<button className='action-btn'>⋯</button>
												<div className='dropdown-content'>
													<div className='context-button'>
														<button
															className='menu-item'
															onClick={() =>
																handleTogglePublish(
																	survey.id,
																	survey.isPublished
																)
															}>
															<img
																src={LockFilled}
																alt='icons-LockFilled'
																className='context-icon'
															/>
															{survey.isPublished
																? 'Снять с публикации'
																: 'Опубликовать'}
														</button>
														<button
															className='menu-item'
															onClick={() => openModal(survey.link)}
															disabled={!survey.link}>
															<img
																src={LinkIcon}
																alt='icons-LinkIcon'
																className='context-iconLink'
															/>
															Поделиться
														</button>
														<button
															className='menu-item danger'
															onClick={() =>
																openModalDelete(survey.id, survey.title)
															}>
															<img
																src={DeleteFilled}
																alt='icons-DeleteFilled'
																className='context-icon'
															/>
															Удалить
														</button>
													</div>
												</div>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
			<ModalLink
				isOpen={isModalOpen}
				onClose={() => setIsModalOpen(false)}
				link={currentLink}
			/>
			<ModalDelete
				isOpen={isModalOpenDelete}
				onClose={() => setIsModalOpenDelete(false)}
				onConfirm={() =>
					currentDelete ? deleteSurvey(currentDelete.id) : undefined
				}
				surveyTitle={currentDelete?.title}
			/>
		</div>
	);
};

export default AccountPage;
