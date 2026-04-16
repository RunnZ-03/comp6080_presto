import { useEffect } from 'react';
import { Button, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { get } from '../utils/helpers';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      message.error('Please log in first');
      navigate('/login');
      return;
    }

    get('/store', token)
      .then((res) => {
        console.log('store:', res);
      })
      .catch((err) => {
        console.error('failed to fetch store:', err);
        message.error(err instanceof Error ? err.message : 'Failed to fetch store');
      });
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    message.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '32px',
        background: '#fffaf0',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px',
        }}
      >
        <h1 style={{ margin: 0, color: '#d97706' }}>Dashboard</h1>

        <Button danger onClick={handleLogout}>
          Logout
        </Button>
      </div>

      <div style={{ color: 'black', fontSize: 24 }}>
        Dashboard loaded
      </div>
    </div>
  );
};

export default Dashboard;