import { render } from 'preact';
import { idbStore, memoryStore } from './store/db';
import { App } from './ui/App';
import './styles.css';
import './theme.css';

// IndexedDB can be missing or blocked (some private modes); fall back to memory and say so.
const store = 'indexedDB' in window ? idbStore() : memoryStore();
render(<App store={store} />, document.getElementById('app')!);
