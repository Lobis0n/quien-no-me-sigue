import './styles/main.css';
import { registerServiceWorker } from './pwa/register-sw';
import { startApp } from './ui/app';

startApp();
registerServiceWorker();
