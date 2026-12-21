import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const initialMetrics = [
  { platform: 'TikTok', views: 0, followers: 0, posts: 0 },
  { platform: 'YouTube', views: 0, followers: 0, posts: 0 },
  { platform: 'Facebook', views: 0, followers: 0, posts: 0 }
];

const words = {
  en: {
    subtitle: 'Plan, publish and understand your social media growth.',
    overview: 'Growth overview', views: 'Views', followers: 'Followers / subscribers',
    posts: 'Posts', update: 'Update metrics', platform: 'Platform',
    caption: 'Caption & hashtag assistant', topic: 'What is your video about?',
    generate: 'Generate ideas', copy: 'Copy text', schedule: 'Video scheduler',
    title: 'Video title', date: 'Publish date and time', add: 'Add',
    campaigns: 'Campaign manager', campaignName: 'Campaign name', goal: 'Goal',
    competitors: 'Competitor tracker', competitorName: 'Account / channel name',
    notes: 'Notes', export: 'Export CSV', pdf: 'Print / save PDF',
    upcoming: 'Scheduled content', noItems: 'Nothing added yet.',
    demo: 'Enter your own figures. Live account data requires official platform API access.',
    saved: 'Saved in this browser', language: 'ភាសាខ្មែរ', remove: 'Remove',
    captionHint: 'Your caption ideas will appear here.', generated: 'Suggested caption',
    connect: 'Not connected', status: 'Status', connections: 'Official account connections', apiUrl: 'Backend server URL', saveUrl: 'Save server URL', check: 'Refresh status', connectNow: 'Connect account', configured: 'Ready to connect', missingConfig: 'Server setup needed', connectionHelp: 'Connect through each platform official authorization page. App secrets stay on the server.'
  },
  km: {
    subtitle: 'រៀបចំ ផ្សព្វផ្សាយ និងតាមដានកំណើនបណ្ដាញសង្គមរបស់អ្នក។',
    overview: 'ទិដ្ឋភាពកំណើន', views: 'ចំនួនមើល', followers: 'អ្នកតាមដាន / Subscribers',
    posts: 'ចំនួនប្រកាស', update: 'កែប្រែស្ថិតិ', platform: 'វេទិកា',
    caption: 'ជំនួយ Caption និង Hashtag', topic: 'តើវីដេអូរបស់អ្នកនិយាយអំពីអ្វី?',
    generate: 'បង្កើតគំនិត', copy: 'ចម្លងអត្ថបទ', schedule: 'កាលវិភាគវីដេអូ',
    title: 'ចំណងជើងវីដេអូ', date: 'ថ្ងៃ និងម៉ោងបង្ហោះ', add: 'បន្ថែម',
    campaigns: 'គ្រប់គ្រងយុទ្ធនាការ', campaignName: 'ឈ្មោះយុទ្ធនាការ', goal: 'គោលដៅ',
    competitors: 'តាមដានគូប្រកួត', competitorName: 'ឈ្មោះគណនី / ឆានែល',
    notes: 'កំណត់ចំណាំ', export: 'នាំចេញ CSV', pdf: 'បោះពុម្ព / រក្សាទុក PDF',
    upcoming: 'មាតិកាតាមកាលវិភាគ', noItems: 'មិនទាន់មានទិន្នន័យទេ។',
    demo: 'សូមបញ្ចូលស្ថិតិរបស់អ្នក។ ទិន្នន័យផ្ទាល់ត្រូវការភ្ជាប់ API ផ្លូវការរបស់វេទិកា។',
    saved: 'រក្សាទុកក្នុងកម្មវិធីរុករកនេះ', language: 'English', remove: 'លុប',
    captionHint: 'គំនិត Caption នឹងបង្ហាញនៅទីនេះ។', generated: 'Caption ស្នើ',
    connect: 'មិនទាន់ភ្ជាប់', status: 'ស្ថានភាព', connections: 'ភ្ជាប់គណនីផ្លូវការ', apiUrl: 'អាសយដ្ឋាន Backend Server', saveUrl: 'រក្សាទុកអាសយដ្ឋាន', check: 'ពិនិត្យស្ថានភាព', connectNow: 'ភ្ជាប់គណនី', configured: 'ត្រៀមភ្ជាប់', missingConfig: 'ត្រូវរៀបចំ Server', connectionHelp: 'ភ្ជាប់តាមទំព័រអនុញ្ញាតផ្លូវការរបស់វេទិកានីមួយៗ។ App Secret ត្រូវរក្សាទុកនៅលើ Server។'
  }
};

function App() {
  const [lang, setLang] = useState('km');
  const t = words[lang];
  const [metrics, setMetrics] = useState(initialMetrics);
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('TikTok');
  const [caption, setCaption] = useState('');
  const [schedule, setSchedule] = useState([]);
  const [videoTitle, setVideoTitle] = useState('');
  const [publishAt, setPublishAt] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [campaignName, setCampaignName] = useState('');
  const [campaignGoal, setCampaignGoal] = useState('');
  const [competitors, setCompetitors] = useState([]);
  const [competitorName, setCompetitorName] = useState('');
  const [competitorNotes, setCompetitorNotes] = useState('');
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('smgb-api-url') || '');
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [connectionError, setConnectionError] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('smgb-data') || '{}');
      if (saved.metrics) setMetrics(saved.metrics);
      if (saved.schedule) setSchedule(saved.schedule);
      if (saved.campaigns) setCampaigns(saved.campaigns);
      if (saved.competitors) setCompetitors(saved.competitors);
    } catch (e) { console.warn('Could not load saved data', e); }
  }, []);

  useEffect(() => {
    localStorage.setItem('smgb-data', JSON.stringify({ metrics, schedule, campaigns, competitors }));
  }, [metrics, schedule, campaigns, competitors]);

  async function checkConnections() {
    if (!apiUrl.trim()) { setConnectionError('Please enter your backend server URL.'); return; }
    try {
      setConnectionError('');
      const response = await fetch(apiUrl.replace(/\/$/, '') + '/api/status');
      if (!response.ok) throw new Error('Server returned HTTP ' + response.status);
      setConnectionStatus(await response.json());
    } catch (error) { setConnectionError(error.message || 'Could not reach backend server.'); }
  }
  function saveApiUrl() {
    const clean = apiUrl.trim().replace(/\/$/, '');
    setApiUrl(clean); localStorage.setItem('smgb-api-url', clean);
    setConnectionStatus(null); setConnectionError('');
  }
  function connectAccount(provider) {
    if (!apiUrl.trim()) { setConnectionError('Enter and save the backend server URL first.'); return; }
    window.location.href = apiUrl.replace(/\/$/, '') + '/api/oauth/' + provider + '/start';
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected'); const error = params.get('oauth_error');
    if (connected) { setConnectionError(connected + ' authorization completed. Refresh status to verify.'); window.history.replaceState({}, '', window.location.pathname); }
    if (error) { setConnectionError(error); window.history.replaceState({}, '', window.location.pathname); }
  }, []);
  const totals = useMemo(() => metrics.reduce((a, m) => ({
    views: a.views + Number(m.views || 0),
    followers: a.followers + Number(m.followers || 0),
    posts: a.posts + Number(m.posts || 0)
  }), { views: 0, followers: 0, posts: 0 }), [metrics]);

  function updateMetric(index, field, value) {
    setMetrics(old => old.map((m, i) => i === index ? { ...m, [field]: Math.max(0, Number(value) || 0) } : m));
  }

  function makeCaption() {
    const subject = topic.trim();
    if (!subject) {
      setCaption(lang === 'km' ? 'សូមបញ្ចូលប្រធានបទវីដេអូជាមុនសិន។' : 'Please enter a video topic first.');
      return;
    }
    const tags = subject.split(/\\s+/).filter(Boolean).slice(0, 3).map(w => '#' + w.replace(/[^\\p{L}\\p{N}_]/gu, '')).join(' ');
    const intro = lang === 'km'
      ? 'តោះមកស្វែងយល់អំពី ' + subject + '! ❤️\nសូមទស្សនារហូតដល់ចប់ ហើយប្រាប់មតិយោបល់របស់អ្នកនៅខាងក្រោម។'
      : 'Let’s explore ' + subject + '! ❤️\nWatch until the end and share your thoughts in the comments.';
    const common = platform === 'TikTok' ? '#TikTok #ForYou #LearnOnTikTok'
      : platform === 'YouTube' ? '#YouTube #Shorts #Subscribe'
      : '#Facebook #Reels #Follow';
    setCaption(intro + '\n\n' + [tags, common].filter(Boolean).join(' '));
  }

  function addSchedule(e) {
    e.preventDefault();
    if (!videoTitle.trim() || !publishAt) return;
    setSchedule(old => [...old, { id: Date.now(), title: videoTitle.trim(), platform, publishAt }].sort((a,b) => a.publishAt.localeCompare(b.publishAt)));
    setVideoTitle(''); setPublishAt('');
  }

  function addCampaign(e) {
    e.preventDefault();
    if (!campaignName.trim()) return;
    setCampaigns(old => [...old, { id: Date.now(), name: campaignName.trim(), goal: campaignGoal.trim() }]);
    setCampaignName(''); setCampaignGoal('');
  }

  function addCompetitor(e) {
    e.preventDefault();
    if (!competitorName.trim()) return;
    setCompetitors(old => [...old, { id: Date.now(), name: competitorName.trim(), notes: competitorNotes.trim() }]);
    setCompetitorName(''); setCompetitorNotes('');
  }

  function exportCsv() {
    const rows = [
      ['Platform','Views','Followers or subscribers','Posts'],
      ...metrics.map(m => [m.platform,m.views,m.followers,m.posts])
    ];
    const csv = '\\uFEFF' + rows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'social-media-growth-report.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app">
      <header className="hero">
        <div className="topline">
          <div className="brand-mark">SM</div>
          <button className="language" onClick={() => setLang(lang === 'km' ? 'en' : 'km')}>{t.language}</button>
        </div>
        <p className="eyebrow">SOCIAL MEDIA TOOLKIT</p>
        <h1>Social Media Growth Booster</h1>
        <p className="hero-subtitle">{t.subtitle}</p>
        <div className="platform-pills"><span>♪ TikTok</span><span>▶ YouTube</span><span>f Facebook</span></div>
      </header>

      <main>
        <section className="section-heading">
          <div><p className="eyebrow">ANALYTICS</p><h2>{t.overview}</h2></div>
          <span className="saved-label">● {t.saved}</span>
        </section>
        <div className="summary-grid">
          <article className="summary-card purple"><span>{t.views}</span><strong>{totals.views.toLocaleString()}</strong><small>All platforms</small></article>
          <article className="summary-card blue"><span>{t.followers}</span><strong>{totals.followers.toLocaleString()}</strong><small>All platforms</small></article>
          <article className="summary-card orange"><span>{t.posts}</span><strong>{totals.posts.toLocaleString()}</strong><small>All platforms</small></article>
        </div>
        <p className="notice">ℹ️ {t.demo}</p>

        <section className="panel">
          <div className="panel-title"><div><p className="eyebrow">CHANNEL DATA</p><h2>{t.update}</h2></div><span className="tag">Manual entry</span></div>
          <div className="metric-table">
            {metrics.map((m, i) => <div className="metric-row" key={m.platform}>
              <strong>{m.platform}</strong>
              <label>{t.views}<input type="number" min="0" value={m.views} onChange={e => updateMetric(i,'views',e.target.value)} /></label>
              <label>{t.followers}<input type="number" min="0" value={m.followers} onChange={e => updateMetric(i,'followers',e.target.value)} /></label>
              <label>{t.posts}<input type="number" min="0" value={m.posts} onChange={e => updateMetric(i,'posts',e.target.value)} /></label>
            </div>)}
          </div>
        </section>

        <section className="panel">
          <p className="eyebrow">ACCOUNT INTEGRATIONS</p><h2>{t.connections}</h2>
          <p className="muted">{t.connectionHelp}</p>
          <label className="field-label">{t.apiUrl}<input type="url" value={apiUrl} onChange={e => setApiUrl(e.target.value)} placeholder="https://your-api-service.onrender.com" /></label>
          <div className="button-row"><button className="secondary" onClick={saveApiUrl}>{t.saveUrl}</button><button className="secondary" onClick={checkConnections}>{t.check}</button></div>
          {connectionError && <p className="notice">{connectionError}</p>}
          <div className="connection-grid">
            {['tiktok','youtube','facebook'].map(provider => {
              const info = connectionStatus?.providers?.[provider];
              return <div className="connection-card" key={provider}>
                <strong>{provider === 'tiktok' ? 'TikTok' : provider === 'youtube' ? 'YouTube' : 'Facebook'}</strong>
                <span className={info?.connected ? 'connected' : 'disconnected'}>{info?.connected ? 'Connected' : info?.configured ? t.configured : t.missingConfig}</span>
                <button className="primary" onClick={() => connectAccount(provider)}>{t.connectNow}</button>
              </div>;
            })}
          </div>
          <small className="muted">Only API-approved metrics are available. Direct publishing requires separate permissions and app review.</small>
        </section>
        <section className="panel">
          <p className="eyebrow">CONTENT STUDIO</p><h2>{t.caption}</h2>
          <label className="field-label">{t.platform}<select value={platform} onChange={e => setPlatform(e.target.value)}><option>TikTok</option><option>YouTube</option><option>Facebook</option></select></label>
          <label className="field-label">{t.topic}<textarea value={topic} onChange={e => setTopic(e.target.value)} rows="3" placeholder={t.topic} /></label>
          <button className="primary" onClick={makeCaption}>{t.generate}</button>
          <div className="output-box"><div className="output-head"><strong>{t.generated}</strong><button className="secondary" onClick={() => caption && navigator.clipboard?.writeText(caption)}>{t.copy}</button></div><p>{caption || t.captionHint}</p></div>
          <small className="muted">Caption suggestions are generated locally; review hashtags and platform rules before posting.</small>
        </section>

        <section className="panel">
          <p className="eyebrow">PUBLISHING</p><h2>{t.schedule}</h2>
          <form onSubmit={addSchedule} className="form-grid">
            <label className="field-label">{t.title}<input value={videoTitle} onChange={e => setVideoTitle(e.target.value)} required placeholder={t.title} /></label>
            <label className="field-label">{t.platform}<select value={platform} onChange={e => setPlatform(e.target.value)}><option>TikTok</option><option>YouTube</option><option>Facebook</option></select></label>
            <label className="field-label">{t.date}<input type="datetime-local" value={publishAt} onChange={e => setPublishAt(e.target.value)} required /></label>
            <button className="primary" type="submit">{t.add}</button>
          </form>
          <h3 className="subheading">{t.upcoming}</h3>
          {schedule.length === 0 ? <p className="muted">{t.noItems}</p> : schedule.map(item => <div className="list-row" key={item.id}><div><strong>{item.title}</strong><small>{item.platform} · {new Date(item.publishAt).toLocaleString()}</small></div><button className="remove" onClick={() => setSchedule(old => old.filter(x => x.id !== item.id))}>{t.remove}</button></div>)}
        </section>

        <div className="two-column">
          <section className="panel">
            <p className="eyebrow">PLANNING</p><h2>{t.campaigns}</h2>
            <form onSubmit={addCampaign}>
              <label className="field-label">{t.campaignName}<input value={campaignName} onChange={e => setCampaignName(e.target.value)} required /></label>
              <label className="field-label">{t.goal}<input value={campaignGoal} onChange={e => setCampaignGoal(e.target.value)} /></label>
              <button className="primary" type="submit">{t.add}</button>
            </form>
            {campaigns.map(c => <div className="list-row" key={c.id}><div><strong>{c.name}</strong><small>{c.goal}</small></div><button className="remove" onClick={() => setCampaigns(old => old.filter(x => x.id !== c.id))}>{t.remove}</button></div>)}
            {campaigns.length === 0 && <p className="muted">{t.noItems}</p>}
          </section>
          <section className="panel">
            <p className="eyebrow">RESEARCH</p><h2>{t.competitors}</h2>
            <form onSubmit={addCompetitor}>
              <label className="field-label">{t.competitorName}<input value={competitorName} onChange={e => setCompetitorName(e.target.value)} required /></label>
              <label className="field-label">{t.notes}<input value={competitorNotes} onChange={e => setCompetitorNotes(e.target.value)} /></label>
              <button className="primary" type="submit">{t.add}</button>
            </form>
            {competitors.map(c => <div className="list-row" key={c.id}><div><strong>{c.name}</strong><small>{c.notes}</small></div><button className="remove" onClick={() => setCompetitors(old => old.filter(x => x.id !== c.id))}>{t.remove}</button></div>)}
            {competitors.length === 0 && <p className="muted">{t.noItems}</p>}
          </section>
        </div>

        <section className="panel export-panel">
          <div><p className="eyebrow">REPORTS</p><h2>Export & reports</h2><p className="muted">Download your entered platform metrics or print this dashboard.</p></div>
          <div className="button-row"><button className="primary" onClick={exportCsv}>{t.export}</button><button className="secondary" onClick={() => window.print()}>{t.pdf}</button></div>
        </section>
      </main>
      <footer className="footer">Social Media Growth Booster · v1.1 · Grow with real audiences</footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
