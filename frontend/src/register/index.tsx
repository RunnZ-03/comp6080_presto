import React from 'react';
import type { FormProps } from 'antd';
import { Button, Form, Input, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../utils/helpers';
import styles from '../auth.module.css';

type FieldType = {
  email?: string;
  password?: string;
  name?: string;
  confirmPassword?: string;
};

const Register: React.FC = () => {
  const navigate = useNavigate();

  const onFinish: FormProps<FieldType>['onFinish'] = async (values) => {
    const { email, name, password } = values;

    try {
      await post<{ token?: string }>('/admin/auth/register', {
        email,
        name,
        password,
      });

      message.success('Register successful');
      navigate('/dashboard');
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('already registered')) {
          message.error('This email is already registered');
        } else {
          message.error(err.message);
        }
      } else {
        message.error('Register failed');
      }
    }
  };

  const onFinishFailed: FormProps<FieldType>['onFinishFailed'] = (errorInfo) => {
    console.log('Failed:', errorInfo);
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
          <div className={styles.badge}>GET STARTED</div>
          <h1 className={styles.title}>
            Create your
            <br />
            account
          </h1>
          <p className={styles.subtitle}>
            Join Presto and start building beautiful, lightweight slide decks in
            one place.
          </p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Sign up</h2>
          <p className={styles.cardDesc}>
            Create an account to start editing and presenting with Presto.
          </p>

          <Form
            className={styles.form}
            name="register-form"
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

            <Form.Item<FieldType>
              label="Confirm Password"
              name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Please confirm your password!' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Passwords do not match!'));
                  },
                }),
              ]}
            >
              <Input.Password placeholder="Please confirm your password" />
            </Form.Item>

            <Form.Item<FieldType>
              label="Name"
              name="name"
              rules={[{ required: true, message: 'Please input your name!' }]}
            >
              <Input placeholder="Please input your name" />
            </Form.Item>

            <Form.Item>
              <Button className={styles.submitBtn} htmlType="submit" type="primary">
                Register
              </Button>
            </Form.Item>

            <div className={styles.switchRow}>
              <Link className={styles.switchLink} to="/login">
                Have Accounts? Sign In Now!
              </Link>
            </div>
          </Form>
        </section>
      </main>
    </div>
  );
};

export default Register;