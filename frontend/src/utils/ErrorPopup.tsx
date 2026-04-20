import { Modal } from 'antd';
import React from 'react';

type ErrorPopupProps = {
  open: boolean;
  message: string;
  onClose: () => void;
};

const ErrorPopup: React.FC<ErrorPopupProps> = ({ open, message, onClose }) => {
  return (
    <Modal
      title="Error"
      open={open}
      onCancel={onClose}
      onOk={onClose}
      okText="Close"
      cancelButtonProps={{ style: { display: 'none' } }}
    >
      <p>{message}</p>
    </Modal>
  );
};

export default ErrorPopup;