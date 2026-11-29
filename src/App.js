import './App.css';
import { IoMdPower } from "react-icons/io";
import Keyboard from './components/Keyboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import appleLogo from './apple-logo.svg'

const FINISH_OPTIONS = [
  { id: 'midnight', label: 'Midnight', swatch: '#1c2432' },
  { id: 'starlight', label: 'Starlight', swatch: '#e8dec8' },
  { id: 'space-grey', label: 'Space Grey', swatch: '#7d8085' },
  { id: 'silver', label: 'Silver', swatch: '#d8dce0' },
];

const FINISH_THEME_COLORS = {
  midnight: '#0b0f17',
  starlight: '#efe9dc',
  'space-grey': '#767a80',
  silver: '#eef0f3',
};

const BRIGHTNESS_STEPS = [0, 35, 70, 100];

const TYPING_PROMPTS = [
  'The quick brown fox jumps over the lazy dog on MacBook Air M2.',
  'Designed by Apple in California with silent scissor switch keys.',
  'const macbook = { chip: "M2", finish: "Midnight", backlit: true };',
];

function App() {
  const [isOn, setIsOn] = useState(true);
  const [text, setText] = useState('');
  const [finish, setFinish] = useState('midnight');
  const [brightness, setBrightness] = useState(80);
  const [isDimmed, setIsDimmed] = useState(false);

  // Settings
  const [layout, setLayout] = useState('ansi'); // 'ansi' | 'iso'
  const [legendStyle, setLegendStyle] = useState('lowercase'); // 'lowercase' | 'uppercase' | 'minimal'
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoDimSeconds, setAutoDimSeconds] = useState(0); // 0 | 5 | 15
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [keyCounts, setKeyCounts] = useState({});

  // Typing Challenge Mode
  const [typingMode, setTypingMode] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const [typingStartTime, setTypingStartTime] = useState(null);
  const [nowTick, setNowTick] = useState(Date.now());

  // Toast feedback
  const [toastMsg, setToastMsg] = useState('');
  const [trackpadPressed, setTrackpadPressed] = useState(false);

  const textareaRef = useRef(null);
  const dimTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const formattedText = Array.isArray(text) ? text.join('') : String(text ?? '');
  const currentPrompt = TYPING_PROMPTS[promptIndex % TYPING_PROMPTS.length];

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 1800);
  }, []);

  const registerActivity = useCallback((keyId) => {
    setIsDimmed(false);
    if (keyId) {
      setKeyCounts((prev) => ({
        ...prev,
        [keyId]: (prev[keyId] || 0) + 1,
      }));
    }
    if (dimTimerRef.current) clearTimeout(dimTimerRef.current);
    if (autoDimSeconds > 0 && isOn && brightness > 0) {
      dimTimerRef.current = setTimeout(() => {
        setIsDimmed(true);
      }, autoDimSeconds * 1000);
    }
  }, [autoDimSeconds, isOn, brightness]);

  useEffect(() => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && FINISH_THEME_COLORS[finish]) {
      metaTheme.setAttribute('content', FINISH_THEME_COLORS[finish]);
    }
  }, [finish]);

  useEffect(() => {
    if (dimTimerRef.current) clearTimeout(dimTimerRef.current);
    setIsDimmed(false);
    if (autoDimSeconds > 0 && isOn && brightness > 0) {
      dimTimerRef.current = setTimeout(() => {
        setIsDimmed(true);
      }, autoDimSeconds * 1000);
    }
    return () => {
      if (dimTimerRef.current) clearTimeout(dimTimerRef.current);
    };
  }, [autoDimSeconds, isOn, brightness]);

  useEffect(() => {
    if (!typingMode || !typingStartTime) return undefined;
    const interval = setInterval(() => setNowTick(Date.now()), 500);
    return () => clearInterval(interval);
  }, [typingMode, typingStartTime]);

  const handleTextChange = useCallback((nextVal) => {
    setText(nextVal);
    if (typingMode && !typingStartTime && nextVal.length > 0) {
      setTypingStartTime(Date.now());
    }
    if (typingMode && nextVal.length === 0) {
      setTypingStartTime(null);
    }
  }, [typingMode, typingStartTime]);

  const adjustBrightness = useCallback((delta) => {
    setIsDimmed(false);
    setBrightness((prev) => {
      const next = Math.min(100, Math.max(0, prev + delta));
      setIsOn(next > 0);
      return next;
    });
  }, []);

  // Typing metrics
  let correctChars = 0;
  for (let i = 0; i < formattedText.length; i += 1) {
    if (formattedText[i] === currentPrompt[i]) {
      correctChars += 1;
    }
  }
  const elapsedMinutes = typingStartTime ? Math.max((nowTick - typingStartTime) / 60000, 1 / 60) : 0;
  const wpm = typingMode && typingStartTime ? Math.round((correctChars / 5) / elapsedMinutes) : 0;
  const accuracy =
    typingMode && formattedText.length > 0
      ? Math.round((correctChars / formattedText.length) * 100)
      : 100;
  const nextExpectedChar =
    typingMode && formattedText.length < currentPrompt.length
      ? currentPrompt[formattedText.length]
      : null;

  const effectiveBrightness = !isOn ? 0 : isDimmed ? Math.min(brightness, 18) : brightness;
  const backlightStrength = effectiveBrightness / 100;

  return (
    <div
      className={`app-shell finish-${finish}`}
      style={{ '--backlight-strength': backlightStrength }}
    >
      <div className='keyboard-section'>
        <div className='container-fluid'>
          <header className='brand-header'>
            <div className='brand-header-main'>
              <div>
                <div className='brand-title-row'>
                  <img
                    src={appleLogo}
                    alt='Apple logo'
                    className='apple-logo'
                  />
                  <h1 className='brand-title'>MacBook Air M2</h1>
                </div>
                <p className='brand-description'>
                  Experience the MacBook Air M2 keyboard feel.
                </p>
              </div>

              {toastMsg && (
                <div className='mac-toast' role='status' aria-live='polite'>
                  {toastMsg}
                </div>
              )}
            </div>
          </header>

          <div className='row g-3 g-xl-4 align-items-start'>
            <div className='col-12 col-lg-9'>
              {typingMode && (
                <div className='typing-banner'>
                  <div className='typing-prompt-text' aria-label='Typing prompt'>
                    {currentPrompt.split('').map((char, idx) => {
                      let status = 'pending';
                      if (idx < formattedText.length) {
                        status = formattedText[idx] === char ? 'correct' : 'wrong';
                      } else if (idx === formattedText.length) {
                        status = 'current';
                      }
                      return (
                        <span key={idx} className={`prompt-char ${status}`}>
                          {char}
                        </span>
                      );
                    })}
                  </div>
                  <div className='typing-stats'>
                    <span><strong>{wpm}</strong> WPM</span>
                    <span><strong>{accuracy}%</strong> ACC</span>
                    <button
                      type='button'
                      className='typing-next-btn'
                      onClick={() => {
                        setPromptIndex((prev) => prev + 1);
                        setText('');
                        setTypingStartTime(null);
                        textareaRef.current?.focus();
                      }}
                    >
                      New Prompt
                    </button>
                  </div>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={formattedText}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder={
                  typingMode
                    ? 'Type the prompt above to measure WPM & accuracy...'
                    : 'Start typing with the keyboard below or your physical keyboard...'
                }
              />

              <div className='toolbar-row'>
                <button
                  type='button'
                  onClick={() => setIsOn((prev) => !prev)}
                  className={`btn power-btn ${isOn ? 'power-on' : ''}`}
                  aria-label='Toggle keyboard power'
                  aria-pressed={isOn}
                  title='Power / Backlight Toggle'
                >
                  <IoMdPower />
                </button>
                <span className='shortcut-hint'>
                  Tip: Try <strong>⌘A</strong> Select All, <strong>⌘C</strong> Copy, <strong>⌘X</strong> Cut, or <strong>⌘⌫</strong> Clear
                </span>
              </div>

              <Keyboard
                isOn={isOn}
                onTogglePower={() => setIsOn((prev) => !prev)}
                setText={handleTextChange}
                text={formattedText}
                finish={finish}
                layout={layout}
                legendStyle={legendStyle}
                soundEnabled={soundEnabled}
                heatmapEnabled={heatmapEnabled}
                keyCounts={keyCounts}
                nextExpectedChar={nextExpectedChar}
                textareaRef={textareaRef}
                onAdjustBrightness={adjustBrightness}
                onKeyActivity={registerActivity}
                onNotify={showToast}
              />

              <div className='trackpad-deck' aria-hidden='true'>
                <button
                  type='button'
                  className={`force-trackpad ${trackpadPressed ? 'pressed' : ''}`}
                  onMouseDown={() => setTrackpadPressed(true)}
                  onMouseUp={() => setTrackpadPressed(false)}
                  onMouseLeave={() => setTrackpadPressed(false)}
                  onClick={() => {
                    textareaRef.current?.focus();
                    showToast('Force Touch Click');
                  }}
                  tabIndex={-1}
                  aria-label='MacBook Air Force Touch Trackpad'
                />
              </div>
            </div>

            <div className='col-12 col-lg-3'>
              <div className='sidebar-card'>
                <div className='finish-panel' aria-label='MacBook Air M2 keyboard finish'>
                  <div className='finish-header'>
                    <span className='finish-kicker'>MacBook Air M2</span>
                    <h3 className='finish-title'>Keyboard Color</h3>
                  </div>
                  <div className='finish-options' role='radiogroup' aria-label='Choose keyboard color'>
                    {FINISH_OPTIONS.map((item) => {
                      const isSelected = finish === item.id;
                      return (
                        <button
                          key={item.id}
                          type='button'
                          role='radio'
                          aria-checked={isSelected}
                          className={`finish-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => setFinish(item.id)}
                        >
                          <span
                            className='finish-swatch'
                            style={{ backgroundColor: item.swatch }}
                            aria-hidden='true'
                          />
                          <span className='finish-name'>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className='brightness-panel' aria-label='Keyboard backlight brightness'>
                  <div className='brightness-top'>
                    <label htmlFor='backlight-slider' className='finish-title'>
                      Backlight Brightness
                    </label>
                    <span className='brightness-value'>
                      {!isOn ? 'Off' : isDimmed ? 'Dim' : `${brightness}%`}
                    </span>
                  </div>

                  <input
                    id='backlight-slider'
                    type='range'
                    min={0}
                    max={100}
                    step={5}
                    value={brightness}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setBrightness(nextVal);
                      setIsDimmed(false);
                      if (nextVal > 0 && !isOn) {
                        setIsOn(true);
                      }
                    }}
                    className='brightness-slider'
                  />

                  <div className='brightness-presets'>
                    {BRIGHTNESS_STEPS.map((step) => (
                      <button
                        key={step}
                        type='button'
                        className={`preset-btn ${brightness === step ? 'selected' : ''}`}
                        onClick={() => {
                          setBrightness(step);
                          setIsDimmed(false);
                          setIsOn(step > 0);
                        }}
                      >
                        {step === 0 ? 'Off' : `${step}%`}
                      </button>
                    ))}
                  </div>

                  <div className='sub-setting-row'>
                    <span className='sub-label'>Auto-Dim</span>
                    <div className='segmented-group'>
                      {[
                        { label: 'Never', val: 0 },
                        { label: '5s', val: 5 },
                        { label: '15s', val: 15 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type='button'
                          className={`seg-btn ${autoDimSeconds === opt.val ? 'active' : ''}`}
                          onClick={() => setAutoDimSeconds(opt.val)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className='brightness-panel' aria-label='Keyboard preferences'>
                  <div className='finish-header'>
                    <h3 className='finish-title'>Keyboard Settings</h3>
                  </div>

                  <div className='sub-setting-row'>
                    <span className='sub-label'>Layout</span>
                    <div className='segmented-group'>
                      <button
                        type='button'
                        className={`seg-btn ${layout === 'ansi' ? 'active' : ''}`}
                        onClick={() => setLayout('ansi')}
                      >
                        US ANSI
                      </button>
                      <button
                        type='button'
                        className={`seg-btn ${layout === 'iso' ? 'active' : ''}`}
                        onClick={() => setLayout('iso')}
                      >
                        UK ISO
                      </button>
                    </div>
                  </div>

                  <div className='sub-setting-row'>
                    <span className='sub-label'>Legends</span>
                    <div className='segmented-group'>
                      <button
                        type='button'
                        className={`seg-btn ${legendStyle === 'lowercase' ? 'active' : ''}`}
                        onClick={() => setLegendStyle('lowercase')}
                      >
                        abc
                      </button>
                      <button
                        type='button'
                        className={`seg-btn ${legendStyle === 'uppercase' ? 'active' : ''}`}
                        onClick={() => setLegendStyle('uppercase')}
                      >
                        ABC
                      </button>
                      <button
                        type='button'
                        className={`seg-btn ${legendStyle === 'minimal' ? 'active' : ''}`}
                        onClick={() => setLegendStyle('minimal')}
                      >
                        ⌘⌥
                      </button>
                    </div>
                  </div>

                  <div className='toggle-list'>
                    <button
                      type='button'
                      className={`toggle-pill ${soundEnabled ? 'on' : ''}`}
                      onClick={() => setSoundEnabled((prev) => !prev)}
                    >
                      <span>Scissor-Switch Sound</span>
                      <span className='pill-state'>{soundEnabled ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type='button'
                      className={`toggle-pill ${typingMode ? 'on' : ''}`}
                      onClick={() => {
                        setTypingMode((prev) => {
                          const next = !prev;
                          setText('');
                          setTypingStartTime(null);
                          return next;
                        });
                      }}
                    >
                      <span>Live WPM Typing Test</span>
                      <span className='pill-state'>{typingMode ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type='button'
                      className={`toggle-pill ${heatmapEnabled ? 'on' : ''}`}
                      onClick={() => setHeatmapEnabled((prev) => !prev)}
                    >
                      <span>Keypress Heatmap</span>
                      <span className='pill-state'>{heatmapEnabled ? 'ON' : 'OFF'}</span>
                    </button>

                    {heatmapEnabled && Object.keys(keyCounts).length > 0 && (
                      <button
                        type='button'
                        className='reset-heatmap-btn'
                        onClick={() => setKeyCounts({})}
                      >
                        Reset Heatmap Data
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;