import './game.css';
import { createApp } from './app.js';

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    dev = params.get('stand') || params.get('lemon');
  }
  return createApp(root, { ...api, dev });
}
