
import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  return (
    <div className="app">
      <header>
        <h1>Social Media Growth Booster</h1>
        <p>Manage your social media growth</p>
      </header>

      <section className="stats">
        <div className="card">
          <h3>TikTok Views</h3>
          <h2>12,800</h2>
        </div>
        <div className="card">
          <h3>YouTube Views</h3>
          <h2>9,400</h2>
        </div>
        <div className="card">
          <h3>Facebook Views</h3>
          <h2>7,200</h2>
        </div>
      </section>

      <section className="card">
        <h2>Growth Dashboard</h2>
        <p>Track your real audience growth.</p>
        <p>TikTok: Not connected</p>
        <p>YouTube: Not connected</p>
        <p>Facebook: Not connected</p>
      </section>

      <section className="card">
        <h2>AI Caption & Hashtag</h2>
        <textarea
          id="topic"
          placeholder="Enter your video topic..."
        />
        <button onClick={() => {
          alert('Caption ideas coming soon!');
        }}>
          Generate Caption
        </button>
      </section>

      <footer>
        Social Media Growth Booster v1.0
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root'))
  .render(<App />);
