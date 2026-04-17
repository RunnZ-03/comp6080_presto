import React, { useEffect, useState } from 'react';
import { Button, Modal, Spin } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { get, put } from '../utils/helpers';
import ErrorPopup from '../utils/ErrorPopup';
import styles from './edit.module.css';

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

const Edit: React.FC = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams();

  const [loading, setLoading] = useState(true);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

  const loadPresentation = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      setLoading(true);

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const foundPresentation = presentations.find(
        (item) => String(item.id) === String(presentationId)
      );

      if (!foundPresentation) {
        showError('Presentation not found');
        navigate('/dashboard');
        return;
      }

      setPresentation(foundPresentation);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load presentation';
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPresentation();
  }, [presentationId]);

  const handleDeletePresentation = async () => {
    try {
      if (!token) {
        navigate('/login');
        return;
      }

      const data = await get<StoreResponse>('/store', token);
      const presentations = data.store?.presentations || [];

      const updatedPresentations = presentations.filter(
        (item) => String(item.id) !== String(presentationId)
      );

      await put(
        '/store',
        {
          store: {
            presentations: updatedPresentations,
          },
        },
        token
      );

      setDeleteModalOpen(false);
      navigate('/dashboard');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete presentation';
      showError(message);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <Spin size="large" />
      </div>
    );
  }

  if (!presentation) {
    return null;
  }

  const slideCount = presentation.slides?.length || 1;
  const firstSlideNumber = 1;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingBlock}>
          <h1 className={styles.title}>{presentation.name}</h1>
          <p className={styles.subTitle}>
            Editing presentation • Slide {firstSlideNumber} / {slideCount}
          </p>
        </div>

        <div className={styles.actions}>
          <Button onClick={() => navigate('/dashboard')}>
            Back
          </Button>

          <Button danger onClick={() => setDeleteModalOpen(true)}>
            Delete Presentation
          </Button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.slide}>
          <div className={styles.slideContent}>
            <h2 className={styles.slideTitle}>{presentation.name}</h2>
            <p className={styles.slideDescription}>
              {presentation.description || 'Empty slide'}
            </p>
          </div>

          <div className={styles.slideNumber}>{firstSlideNumber}</div>
        </div>
      </main>

      <Modal
        title="Are you sure?"
        open={deleteModalOpen}
        onCancel={() => setDeleteModalOpen(false)}
        footer={[
          <Button key="no" onClick={() => setDeleteModalOpen(false)}>
            No
          </Button>,
          <Button
            key="yes"
            type="primary"
            danger
            onClick={handleDeletePresentation}
          >
            Yes
          </Button>,
        ]}
      >
        <p>This presentation will be deleted permanently.</p>
      </Modal>

      <ErrorPopup
        open={errorOpen}
        message={errorMessage}
        onClose={() => setErrorOpen(false)}
      />
    </div>
  );
};

export default Edit;