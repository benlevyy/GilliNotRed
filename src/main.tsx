import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { StoreProvider } from './data/StoreContext';
import App from './App';
import './styles.css';

const demo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');
const Provider = demo ? lazy(() => import('./data/DemoStore').then((m) => ({ default: m.DemoStoreProvider }))) : StoreProvider;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <Provider>
        <App />
      </Provider>
    </Suspense>
  </StrictMode>,
);
