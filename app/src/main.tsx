import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import './estilo.css';
import { App } from './App.tsx';
import { Loja } from './dados/loja.tsx';

createRoot(document.getElementById('raiz')!).render(<MotionConfig reducedMotion="user"><Loja><App /></Loja></MotionConfig>);
