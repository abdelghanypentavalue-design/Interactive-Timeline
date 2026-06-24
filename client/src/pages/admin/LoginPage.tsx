import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '../../stores/authStore';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import styles from './LoginPage.module.css';

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setError('');
    setLoading(true);
    try {
      await login(data.email, data.password);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logo}>SS</div>
          <h1>Shutter Studio</h1>
          <p>Interactive Timeline Platform</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            {...register('email', { required: true })}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            {...register('password', { required: true })}
          />
          {error && <p className={styles.error}>{error}</p>}
          <Button type="submit" loading={loading} className={styles.submit}>
            Sign In
          </Button>
        </form>
      </div>
    </div>
  );
}
