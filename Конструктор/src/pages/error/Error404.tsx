import { useNavigate } from 'react-router-dom';

import './Error404.css';

import error404 from '../../img/Error/error404Icon.png';

function Error404() {
	const navigate = useNavigate();

	return (
		<div className='Error-container'>
			<div className='Error-container-inner'>
				<img src={error404} alt='Ошибка 404' className='error-icon' />
				<div className='error-text'>
					Ошибка 404
					<br />
					<div className='error-text-inner'>
						К сожалению, запрашиваемая <br />
						Вами страница не найдена...
					</div>
				</div>
				<button className='error-button' onClick={() => navigate('/Account')}>
					В личный кабинет
				</button>
			</div>
		</div>
	);
}

export default Error404;
