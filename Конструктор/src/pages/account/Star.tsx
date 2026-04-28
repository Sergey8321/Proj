import React, { useState } from 'react';
import './Star.css';

interface StarProps {
	isFilled: boolean;
	onToggle: () => void;
}

const Star: React.FC<StarProps> = ({ isFilled, onToggle }) => {
	const [isAnimating, setIsAnimating] = useState(false);

	const handleClick = (e: React.MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();

		setIsAnimating(true);
		onToggle();
		setTimeout(() => setIsAnimating(false), 400);
	};

	return (
		<button
			className={`star-button ${isAnimating ? 'animating' : ''}`}
			onClick={handleClick}
			type='button'>
			<svg
				className={`star-svg ${isFilled ? 'filled' : ''}`}
				viewBox='0 0 24 24'
				xmlns='http://www.w3.org/2000/svg'>
				<path
					d='M12 1.5l3.09 6.26L22 8.77l-5 4.87 1.18 6.88L12 17.27l-6.18 3.25L7 13.64l-5-4.87 6.91-1.01L12 1.5z'
					strokeLinecap='round'
					strokeLinejoin='round'
				/>
			</svg>
		</button>
	);
};

export default Star;
