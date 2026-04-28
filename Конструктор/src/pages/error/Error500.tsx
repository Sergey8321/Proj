import { useNavigate } from 'react-router-dom';

import './Error404.css';

import error500 from '../../img/Error/error500Icon.png';

function Error500() {
	const navigate = useNavigate();

	return (
		<div className='Error-container'>
			<div className='Error-container-inner'>
				<img src={error500} alt='Ошибка 500' className='error-icon' />
				<div className='error-text'>
					Ошибка сервера
					<br />
					<div className='error-text-inner'>
						На сервера произошла непредвиденная ошибка <br />
						Пожалуйста, подождите, вскоре она будет исправлена
					</div>
				</div>
			</div>
		</div>
	);
}

export default Error500;
