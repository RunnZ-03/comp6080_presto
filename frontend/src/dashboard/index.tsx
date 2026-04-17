import React, { useEffect, useState } from 'react';
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Upload,
  type UploadFile,
  type UploadProps,
} from 'antd';
import { PlusOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { get, put } from '../utils/helpers';
import styles from './dashboard.module.css';

type RawPresentation = {
  id?: string | number;
  name?: string;
  description?: string;
  thumbnail?: string;
  slides?: unknown[];
};

type PresentationCardData = {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  slidesCount: number;
};

type CreatePresentationForm = {
  name: string;
  description?: string;
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm<CreatePresentationForm>();

  const [presentations, setPresentations] = useState<PresentationCardData[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [thumbnail, setThumbnail] = useState('');
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    void loadPresentations();
  }, [navigate, token]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const loadPresentations = async () => {
    if (!token) return;

    try {
      const res = await get<{ store?: { presentations?: RawPresentation[] } }>(
        '/store',
        token
      );

      const rawPresentations = Array.isArray(res.store?.presentations)
        ? res.store.presentations
        : [];

      const mapped: PresentationCardData[] = rawPresentations.map((item, index) => ({
        id: String(item.id ?? index),
        name: item.name ?? 'Untitled Presentation',
        description: item.description ?? '',
        thumbnail: item.thumbnail ?? '',
        slidesCount: Array.isArray(item.slides) ? item.slides.length : 1,
      }));

      setPresentations(mapped);
    } catch (error) {
      console.error('Failed to load presentations:', error);
    }
  };

  const openCreateModal = () => {
    form.resetFields();
    setThumbnail('');
    setFileList([]);
    setModalOpen(true);
  };

  const closeCreateModal = () => {
    setModalOpen(false);
  };

  const handleCreate = async (values: CreatePresentationForm) => {
    if (!token) return;

    try {
      setCreating(true);

      const res = await get<{ store?: Record<string, unknown> }>('/store', token);
      const currentStore = res.store ?? {};

      const currentPresentations = Array.isArray(
        (currentStore as { presentations?: RawPresentation[] }).presentations
      )
        ? ((currentStore as { presentations?: RawPresentation[] }).presentations ?? [])
        : [];

      const newPresentation: RawPresentation = {
        id: `${Date.now()}`,
        name: values.name,
        description: values.description ?? '',
        thumbnail: thumbnail || '',
        slides: [{}],
      };

      const updatedStore = {
        ...currentStore,
        presentations: [...currentPresentations, newPresentation],
      };

      await put('/store', { store: updatedStore }, token);

      closeCreateModal();
      await loadPresentations();
    } catch (error) {
      console.error('Failed to create presentation:', error);
    } finally {
      setCreating(false);
    }
  };

  const uploadProps: UploadProps = {
    accept: 'image/*',
    fileList,
    beforeUpload: (file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === 'string') {
          setThumbnail(result);
          setFileList([
            {
              uid: file.uid,
              name: file.name,
              status: 'done',
              url: result,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
      return false;
    },
    onRemove: () => {
      setThumbnail('');
      setFileList([]);
    },
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Dashboard</h1>

        <div className={styles.actions}>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            New presentation
          </Button>

          <Button danger icon={<LogoutOutlined />} onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </div>

      {presentations.length === 0 ? (
        <div className={styles.emptyWrap}>
          <Empty
            description="No presentations yet"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      ) : (
        <div className={styles.grid}>
          {presentations.map((presentation) => (
            <button
              key={presentation.id}
              type="button"
              className={styles.card}
              onClick={() => navigate(`/edit/${presentation.id}`)}
            >
              <div className={styles.cardInner}>
                <div className={styles.thumbSection}>
                  {presentation.thumbnail ? (
                    <div
                      className={styles.thumbImage}
                      style={{ backgroundImage: `url(${presentation.thumbnail})` }}
                      aria-label={`${presentation.name} thumbnail`}
                    />
                  ) : (
                    <div
                      className={styles.thumbEmpty}
                      aria-label="Empty thumbnail placeholder"
                    />
                  )}
                </div>

                <div className={styles.infoSection}>
                  <div className={styles.cardName}>{presentation.name}</div>

                  {presentation.description && (
                    <div className={styles.cardDescription}>
                      {presentation.description}
                    </div>
                  )}

                  <div className={styles.cardSlides}>
                    Slides: {presentation.slidesCount}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        title="Create new presentation"
        open={modalOpen}
        onCancel={closeCreateModal}
        onOk={() => form.submit()}
        okText="Create"
        confirmLoading={creating}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            label="Name"
            name="name"
            rules={[{ required: true, message: 'Please enter presentation name' }]}
          >
            <Input placeholder="Enter presentation name" />
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea
              rows={3}
              placeholder="Enter presentation description"
            />
          </Form.Item>

          <Form.Item label="Thumbnail">
            <Upload listType="picture-card" maxCount={1} {...uploadProps}>
              {fileList.length >= 1 ? null : (
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              )}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Dashboard;