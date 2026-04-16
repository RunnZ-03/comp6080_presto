import React from 'react';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import styles from './landing.module.css';




const Landing: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <header className={styles.header}>
          <div className={styles.logoWrap}>
            <div className={styles.logoBox}>P</div>
            <span className={styles.logoText}>Presto</span>
          </div>

          <div className={styles.navActions}>
            <Button className={styles.loginBtn} onClick={() => navigate('/login')}>
              Log in
            </Button>
            <Button className={styles.signupBtn} onClick={() => navigate('/register')}>
              Sign up
            </Button>
          </div>
        </header>

        <div className={styles.heroContent}>
          <div className={styles.left}>
            <div className={styles.badge}>NEW · Lightweight presentation builder</div>

            <h1 className={styles.title}>
              Make better
              <br />
              presentations
            </h1>

            <p className={styles.subtitle}>
              Create engaging slide decks faster with Presto. A lean, modern
              alternative for building, editing, and presenting beautiful slides
              in one place.
            </p>

            <div className={styles.ctaRow}>
              <Button
                size="large"
                className={styles.primaryBtn}
                onClick={() => navigate('/register')}
              >
                Start presenting
              </Button>
              <Button
                size="large"
                className={styles.secondaryBtn}
                onClick={() => navigate('/login')}
              >
                Log in
              </Button>
            </div>

            <div className={styles.points}>
              <span>Fast setup</span>
              <span>Clean editing UI</span>
              <span>Built for presentations</span>
            </div>
          </div>

          <div className={styles.right}>
            <div className={styles.editorShell}>
              <div className={styles.editorTop}>
                <span />
                <span />
                <span />
              </div>

              <div className={styles.editorBody}>
                <div className={styles.toolbar}>
                  <div>T</div>
                  <div>🖼</div>
                  <div>▶</div>
                  <div>{'</>'}</div>
                </div>

                <div className={styles.slideArea}>
                  <div className={styles.slideCanvas}>
                    <h2 className={styles.slideTitle}>Title Text</h2>
                    <div className={styles.line1} />
                    <div className={styles.line2} />
                    <div className={styles.plusBtn}>+</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className={styles.features}>
          <div className={styles.featureCard}>
            <h3>Create fast</h3>
            <p>Build a presentation quickly with a clean and simple editing flow.</p>
          </div>

          <div className={styles.featureCard}>
            <h3>Present clearly</h3>
            <p>Keep your slides focused, lightweight, and easy to navigate.</p>
          </div>

          <div className={styles.featureCard}>
            <h3>Edit with ease</h3>
            <p>Manage slides, text, images, videos, and code in one place.</p>
          </div>
        </section>
      </section>
    </div>
  );
};

export default Landing;