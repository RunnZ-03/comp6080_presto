import React from 'react';
import type { FormProps } from 'antd';
import { Button, Form, Input, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../utils/helpers';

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
      const res = await post<{ token?: string }>('/admin/auth/register', {
        email,
        name,
        password,
      });

      console.log('Success:', res);
      message.success('Register successful');
      navigate('/dashboard');
    } catch (err) {
      console.log('Fail:', err);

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
<Form
      name="register-form"
      labelCol={{ span: 10 }}
      wrapperCol={{ span: 16 }}
      style={{ maxWidth: 600 }}
      onFinish={onFinish}
      onFinishFailed={onFinishFailed}
      autoComplete="off"
    >
      <Form.Item<FieldType>
        label="Email"
        name="email"
        rules={[
          {
            required: true,
            message: 'Please input your email!',
          },
          {
            type: 'email',
            message: 'Please input a valid email!',
          },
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
        <Link to="/login">Have Accounts? Sign In Now!</Link>
      </Form.Item>

      <Form.Item label={null}>
        <Button type="primary" htmlType="submit">
          Register
        </Button>
      </Form.Item>
    </Form>
  );
};

export default Register;