import React, { useState } from 'react';
import type { FormProps } from 'antd';
import { Button, Form, Input } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../utils/helpers';
import styles from '../auth.module.css';
import ErrorPopup from '../utils/ErrorPopup';

type FieldType = {
  email?: string;
  password?: string;
};

const Login: React.FC = () => {
  const navigate = useNavigate();

  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setErrorOpen(true);
  };

  const onFinish = async (values: FieldType) => {
    const { email, password } = values;

    try {
      const res = await post<{ token: string }>('/admin/auth/login', {
        email,
        password,
      });

      localStorage.setItem('token', res.token);
      navigate('/dashboard');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const onFinishFailed: FormProps<FieldType>['onFinishFailed'] = () => {
    showError('Please check your input and try again.');
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logoWrap}>
          <div className={styles.logoBox}>P</div>
          <span className={styles.logoText}>Presto</span>
        </div>

        <Button className={styles.backBtn} onClick={() => navigate('/')}>
          Back to home
        </Button>
      </header>

      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.badge}>WELCOME BACK</div>
          <h1 className={styles.title}>
            Log in to
            <br />
            Presto
          </h1>
          <p className={styles.subtitle}>
            Continue building and presenting your slides with a lightweight,
            modern editor experience.
          </p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Sign in</h2>
          <p className={styles.cardDesc}>
            Enter your account details to access your presentations.
          </p>

          <Form
            className={styles.form}
            name="login-form"
            layout="vertical"
            onFinish={onFinish}
            onFinishFailed={onFinishFailed}
            autoComplete="off"
          >
            <Form.Item<FieldType>
              label="Email"
              name="email"
              rules={[
                { required: true, message: 'Please input your email!' },
                { type: 'email', message: 'Please input a valid email!' },
              ]}
            >
              <Input placeholder="Please input your email" />
            </Form.Item>

            <Form.Item<FieldType>
              label="Password"
              name="password"
              rules={[{ required: true, message: 'Please input your password!' }]}
            >
              <Input.Password placeholder="Please input your password" />
            </Form.Item>

            <Form.Item>
              <Button className={styles.submitBtn} htmlType="submit" type="primary">
                Login
              </Button>
            </Form.Item>

            <div className={styles.switchRow}>
              <Link className={styles.switchLink} to="/register">
                No Accounts? Register Now!
              </Link>
            </div>
          </Form>
        </section>
      </main>

      <ErrorPopup
        open={errorOpen}
        message={errorMessage}
        onClose={() => setErrorOpen(false)}
      />
    </div>
  );
};

export default Login;