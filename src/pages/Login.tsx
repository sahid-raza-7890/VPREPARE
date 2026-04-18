import { AuthView } from '../features/auth/AuthView';

export default function Login({ onLogin }: { onLogin: () => void }) {
  return <AuthView onSuccess={onLogin} onBack={() => window.history.back()} />;
}
