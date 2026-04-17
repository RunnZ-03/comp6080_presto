import React, { useEffect, useState } from 'react';
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Upload,
} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import { PlusOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { get, put } from '../utils/helpers';
import ErrorPopup from '../utils/ErrorPopup';
import styles from './dashboard.module.css';

type Slide = Record<string, unknown>;

type Presentation = {
  id: number;
  name: string;
  description?: string;
  thumbnail?: string;
  slides: Slide[];
};

type StoreResponse = {
  store?: {
    presentations?: Presentation[];
  };
};

type FormValues = {
  name: string;
  description?: string;
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [thumbnail, setThumbnail] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [form] = Form.useForm<FormValues>();

  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

  const loadPresentations = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      const data = await get<StoreResponse>('/store', token);
      setPresentations(data.store?.presentations || []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load presentations';
      showError(message);
    }
  };

  useEffect(() => {
    void loadPresentations();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });

  const handleThumbnailBeforeUpload = async (file: File) => {
    try {
      const base64 = await fileToBase64(file);
      setThumbnail(base64);
    } catch {
      showError('Failed to read thumbnail file');
    }
    return false;
  };

  const handleCreatePresentation = async (values: FormValues) => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setLoading(true);

      const data = await get<StoreResponse>('/store', token);
      const existing = data.store?.presentations || [];

      const newPresentation: Presentation = {
        id: Date.now(),
        name: values.name,
        description: values.description || '',
        thumbnail,
        slides: [{}],
      };

      await put(
        '/store',
        {
          store: {
            presentations: [...existing, newPresentation],
          },
        },
        token
      );

      setModalOpen(false);
      form.resetFields();
      setThumbnail('');
      await loadPresentations();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create presentation';
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.logoWrap}>
          <div className={styles.logoBox}>P</div>
          <div className={styles.logoText}>Presto</div>
        </div>

        <div className={styles.actions}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            className={styles.newBtn}
            onClick={() => setModalOpen(true)}
          >
            New presentation
          </Button>

          <Button
            danger
            icon={<LogoutOutlined />}
            className={styles.logoutBtn}
            onClick={handleLogout}
          >
            Logout
          </Button>
        </div>
      </div>

      <div className={styles.content}>
        {presentations.length === 0 ? (
          <div className={styles.emptyWrap}>
            <Empty description="No presentations yet" />
          </div>
        ) : (
          <div className={styles.grid}>
            {presentations.map((presentation) => (
              <div
                key={presentation.id}
                className={styles.card}
                onClick={() => navigate(`/edit/${presentation.id}`)}
              >
                <div className={styles.cardInner}>
                  <div className={styles.thumbSection}>
                    {presentation.thumbnail ? (
                      <div
                        className={styles.thumbImage}
                        style={{
                          backgroundImage: `url(${presentation.thumbnail})`,
                        }}
                      />
                    ) : (
                      <div className={styles.thumbEmpty} />
                    )}
                  </div>

                  <div className={styles.infoSection}>
                    <div className={styles.cardName}>{presentation.name}</div>

                    {presentation.description ? (
                      <div className={styles.cardDescription}>
                        {presentation.description}
                      </div>
                    ) : null}

                    <div className={styles.cardSlides}>
                      Slides: {presentation.slides.length}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        title="Create new presentation"
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
          setThumbnail('');
        }}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreatePresentation}>
          <Form.Item
            label="Name"
            name="name"
            rules={[{ required: true, message: 'Please enter a name' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item label="Thumbnail">
            <Upload
              beforeUpload={handleThumbnailBeforeUpload}
              maxCount={1}
              fileList={[] as UploadFile[]}
              showUploadList={false}
            >
              <Button>Upload</Button>
            </Upload>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={loading} block>
              Create
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <ErrorPopup
        open={errorOpen}
        message={errorMessage}
        onClose={() => setErrorOpen(false)}
      />
    </div>
  );
};

export default Dashboard;