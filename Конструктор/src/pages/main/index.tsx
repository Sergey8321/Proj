import { Container } from '@mui/material';
import clsx from 'clsx';
import s from './main.module.scss';

function Main() {
	return <Container maxWidth='sm' className={clsx(s.container)} />;
}

export default Main;
