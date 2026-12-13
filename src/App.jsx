import React, { useCallback, useState } from 'react';
import PortraitScene from './PortraitScene.jsx';

function Icon({ name }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'rotate') return <svg {...common}><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6.5L20 12M4 12l2 5.5A7 7 0 0 0 18.4 15"/></svg>;
  if (name === 'pause') return <svg {...common}><path d="M8 5v14M16 5v14"/></svg>;
  if (name === 'play') return <svg {...common}><path d="m8 5 12 7-12 7z"/></svg>;
  if (name === 'home') return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/></svg>;
  return null;
}

export default function App() {
  const [autoRotate, setAutoRotate] = useState(false);
  const [spinSignal, setSpinSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const handleReady = useCallback((ready) => setSceneReady(ready), []);

  const resetView = () => {
    setAutoRotate(false);
    setResetSignal((value) => value + 1);
  };

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Portrait 360 home">
          <span className="brand-mark"><span /></span>
          <span>PORTRAIT<span className="brand-light">360</span></span>
        </a>
        <div className="topbar-right"><span className="live-dot" /> INTERACTIVE 3D EXPERIENCE</div>
      </header>

      <section className="hero" id="top">
        <div className="intro-column">
          <div className="eyebrow"><span /> A MOMENT, FROM EVERY ANGLE</div>
          <h1>A portrait<br />in <em>motion.</em></h1>
          <p className="intro-copy">A familiar moment, given a new dimension. Explore this portrait in a beautiful, interactive 3D space.</p>

          <div className="rule" />
          <div className="experience-label">THE EXPERIENCE</div>
          <div className="feature-list">
            <div className="feature-item"><span className="feature-number">01</span><div><strong>Rotate freely</strong><small>Drag left or right to turn the portrait.</small></div></div>
            <div className="feature-item"><span className="feature-number">02</span><div><strong>Find your angle</strong><small>Move vertically for a gentle perspective tilt.</small></div></div>
            <div className="feature-item"><span className="feature-number">03</span><div><strong>Take in the details</strong><small>Use your mouse wheel or trackpad to zoom.</small></div></div>
          </div>

          <div className="note-card"><span className="note-star">✦</span><p><strong>One photo, one special moment.</strong><br />The 360° effect rotates the original photograph as a 3D display; it does not invent unseen side or back views.</p></div>
        </div>

        <div className="viewer-column">
          <div className="viewer-heading"><div><span className="viewer-kicker">NOW EXPLORING</span><h2>360° Portrait View</h2></div><div className="viewer-status"><span className={sceneReady ? 'status-dot ready' : 'status-dot'} />{sceneReady ? 'READY' : 'LOADING'}</div></div>
          <div className="viewer-frame">
            <div className="frame-corner corner-tl" /><div className="frame-corner corner-tr" /><div className="frame-corner corner-bl" /><div className="frame-corner corner-br" />
            <PortraitScene autoRotate={autoRotate} spinSignal={spinSignal} resetSignal={resetSignal} onReady={handleReady} />
            <div className="viewer-bottomline"><span>FIG. 01 <i /> PORTRAIT STUDY</span><span>DRAG · ROTATE · EXPLORE</span></div>
          </div>
          <div className="controls-row">
            <button className="control-button primary-control" onClick={() => setSpinSignal((value) => value + 1)}><Icon name="rotate" /><span>360° Spin</span></button>
            <button className={`control-button ${autoRotate ? 'active-control' : ''}`} onClick={() => setAutoRotate((value) => !value)}><Icon name={autoRotate ? 'pause' : 'play'} /><span>{autoRotate ? 'Pause' : 'Auto rotate'}</span></button>
            <button className="control-button reset-control" onClick={resetView}><Icon name="home" /><span>Reset view</span></button>
          </div>
          <div className="mobile-tip">On mobile, touch and drag the portrait to rotate it.</div>
        </div>
      </section>

      <footer className="footer"><span>PORTRAIT<span className="brand-light">360</span> <i /> A LITTLE MOMENT, REIMAGINED</span><span>MADE FOR THE WEB <b>✦</b></span></footer>
    </main>
  );
}
