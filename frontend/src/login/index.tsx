import React from 'react';
import type { FormProps } from 'antd';
import { Button, Form, Input, message} from 'antd';
import {Link,useNavigate} from "react-router-dom";
import { post } from '../utils/helpers';

type FieldType = {
  email?: string;
  password?: string;
};



const Login: React.FC = () => {
    const navigate = useNavigate();
    const onFinish = async (values: FieldType) => {
    const { email, password } = values;

    try {
      const res = await post<{ token: string }>('/admin/auth/login', {
        email,
        password,
      });

      console.log('Success:', res);
      message.success('Login successful');
      localStorage.setItem('token', res.token);
      navigate('/dashboard');
    } catch (err) {
      console.log('Fail:', err);
      message.error(err instanceof Error ? err.message : 'Login failed');
    }
    
         
  };



  const onFinishFailed: FormProps<FieldType>['onFinishFailed'] = (errorInfo) => {
    console.log('Failed:', errorInfo);
  };
  return(
    <Form
    name="login-form"
    labelCol={{ span: 8 }}
    wrapperCol={{ span: 16 }}
    style={{ maxWidth: 600 }}
    initialValues={{ remember: true }}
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
            message: 'Please input your email!' 
        },
        { 
            type: "email", 
            message: 'Please input a vaild email!' 
        }
    ]}
    >
      <Input placeholder='Please input your email'/>
    </Form.Item>

    <Form.Item<FieldType>
      label="Password"
      name="password"
      rules={[{ required: true, message: 'Please input your password!' }]}
    >
      <Input.Password placeholder='Please input your password'/>
    </Form.Item>

    <Form.Item>
        <Link to ="/register">No Accounts? Register Now!</Link> 
    </Form.Item>

    <Form.Item label={null}>
      <Button type="primary" htmlType="submit">
        Login
      </Button>
    </Form.Item>
  </Form>
  );
  
};

export default Login;