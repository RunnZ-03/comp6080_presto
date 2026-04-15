import React from 'react';
import type { FormProps } from 'antd';
import { Button, Form, Input } from 'antd';
import {Link} from "react-router-dom";

type FieldType = {
  email?: string;
  password?: string;
};

const onFinish: FormProps<FieldType>['onFinish'] = (values) => {
  console.log('Success:', values);
};

const onFinishFailed: FormProps<FieldType>['onFinishFailed'] = (errorInfo) => {
  console.log('Failed:', errorInfo);
};

const Login: React.FC = () => (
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

export default Login;