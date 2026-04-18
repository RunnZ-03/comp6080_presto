import React, { useEffect, useState } from 'react';
import { Button, Modal, Spin, Form, Input, Upload } from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  EditOutlined,
  PictureOutlined,
  PlusOutlined,
  LeftOutlined,
  RightOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { get, put } from '../utils/helpers';
import ErrorPopup from '../utils/ErrorPopup';
import styles from './edit.module.css';

type Slide = Record<string, unknown>;

type Presentation = {
  id: number | string;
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

type TitleFormValues = {
  title: string;
};

const Edit: React.FC = () => {
  const navigate = useNavigate();
  const { presentationId } = useParams();

  const [loading, setLoading] = useState(true);
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [thumbnailModalOpen, setThumbnailModalOpen] = useState(false);
  const [createSlideModalOpen, setCreateSlideModalOpen] = useState(false);
  const [deleteSlideModalOpen, setDeleteSlideModalOpen] = useState(false);
  const [newThumbnail, setNewThumbnail] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);
  const [savingThumbnail, setSavingThumbnail] = useState(false);
  const [addingSlide, setAddingSlide] = useState(false);
  const [deletingSlide, setDeletingSlide] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [titleForm] = Form.useForm<TitleFormValues>();

  const token = localStorage.getItem('token');

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorOpen(true);
  };

  const clampIndex = (index: number, length: number) => {
    if (length <= 0) return 0;
    if (index < 0) return 0;
    if (index > length - 1) return length - 1;
    return index;
  };

  const loadPresentation = async (preferredIndex?: number) => {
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

      const slides = foundPresentation.slides?.length
        ? foundPresentation.slides
        : [{}];

      const normalisedPresentation = {
        ...foundPresentation,
        slides,
      };

      setPresentation(normalisedPresentation);

      if (typeof preferredIndex === 'number') {
        setCurrentSlideIndex(clampIndex(preferredIndex, slides.length));
      } else {
        setCurrentSlideIndex((prev) => clampIndex(prev, slides.length));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load presentation';
      showError(message);
    } finally {
      setLoading(false);
    }
  }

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

      <Modal
        title="Create new slide?"
        open={createSlideModalOpen}
        onCancel={() => setCreateSlideModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setCreateSlideModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="create"
            type="primary"
            loading={addingSlide}
            onClick={handleAddSlide}
          >
            Create
          </Button>,
        ]}
      >
        <p>A new slide will be added to the end of this presentation.</p>
      </Modal>

      <Modal
        title="Delete this slide?"
        open={deleteSlideModalOpen}
        onCancel={() => setDeleteSlideModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setDeleteSlideModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="delete"
            type="primary"
            danger
            loading={deletingSlide}
            onClick={handleDeleteSlide}
          >
            Delete
          </Button>,
        ]}
      >
        <p>This will delete the current slide.</p>
      </Modal>

      <Modal
        title="Edit Title"
        open={titleModalOpen}
        onCancel={() => setTitleModalOpen(false)}
        footer={null}
      >
        <Form form={titleForm} layout="vertical" onFinish={handleSaveTitle}>
          <Form.Item
            label="Presentation Title"
            name="title"
            rules={[{ required: true, message: 'Please enter a title' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={savingTitle} block>
              Save
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Update Thumbnail"
        open={thumbnailModalOpen}
        onCancel={() => setThumbnailModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setThumbnailModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="save"
            type="primary"
            loading={savingThumbnail}
            onClick={handleSaveThumbnail}
          >
            Save
          </Button>,
        ]}
      >
        <div className={styles.thumbnailModalBody}>
          <div className={styles.thumbnailModalPreviewWrap}>
            {newThumbnail ? (
              <div
                className={styles.thumbnailModalPreview}
                style={{ backgroundImage: `url(${newThumbnail})` }}
              />
            ) : (
              <div className={styles.thumbnailModalEmpty}>No thumbnail selected</div>
            )}
          </div>

          <Upload
            beforeUpload={handleThumbnailBeforeUpload}
            maxCount={1}
            fileList={[] as UploadFile[]}
            showUploadList={false}
          >
            <Button block>Upload New Thumbnail</Button>
          </Upload>
        </div>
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