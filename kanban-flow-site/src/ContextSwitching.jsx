import React, { useEffect, useMemo, useRef, useState } from 'react';
import './context-switching.css';

const DURATION = 60;
const STEPS = [
  {
    heading: 'Numbers',
    name: 'Round 1',
    instruction: 'Write 1–10, then repeat 1–10 until the timer ends.',
    measure: 'Count each correctly completed number.',
    input: 'Numbers written',
    placeholder: 'e.g., 48',
  },
  {
    heading: 'Letters',
    name: 'Round 2',
    instruction: 'Write A–Z, then start again at A until the timer ends.',
    measure: 'Count each correctly completed letter.',
    input: 'Letters written',
    placeholder: 'e.g., 52',
  },
  {
    heading: 'Switching',
    name: 'Round 3',
    instruction: 'Alternate: 1-A, 2-B, 3-C … 10-J, then start again at 1-A.',
    measure: 'Count complete number–letter pairs. One pair counts as ONE, not two.',
    input: 'Complete pairs written',
    placeholder: 'e.g., 16',
  },
];

const MAX_COUNT = 500;
function validCount(v) {
  return v !== '' && /^\d+$/.test(String(v)) && Number(v) >= 0 && Number(v) <= MAX_COUNT;
}
function getEstimate([n, l, p]) {
  if (!validCount(n) || !validCount(l) || !validCount(p) || Number(n) === 0 || Number(l) === 0) return null;
  const numbers = Number(n), letters = Number(l), pairs = Number(p);
  const baseline = numbers * letters / (numbers + letters);
  const rawGap = (1 - pairs / baseline) * 100;
  return { baseline, pairs, gap: Math.max(0, Math.min(100, rawGap)), faster: pairs > baseline };
}
function asClock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function ContextSwitching() {
  const [round, setRound] = useState(0);
  const [seconds, setSeconds] = useState(DURATION);
  const [running, setRunning] = useState(false);
  const [finishedTimer, setFinishedTimer] = useState(false);
  const [entry, setEntry] = useState('');
  const [counts, setCounts] = useState(['', '', '']);
  const [showResults, setShowResults] = useState(false);
  const target = useRef(null);
  const remaining = useRef(DURATION);
  const current = STEPS[round];
  const estimate = useMemo(() => getEstimate(counts), [counts]);

  useEffect(() => {
    if (!running) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.ceil((target.current - Date.now()) / 1000));
      remaining.current = left;
      setSeconds(left);
      if (left === 0) {
        setRunning(false);
        setFinishedTimer(true);
      }
    };
    tick();
    const interval = window.setInterval(tick, 150);
    return () => window.clearInterval(interval);
  }, [running]);

  const startTimer = () => {
    if (remaining.current === 0) {
      remaining.current = DURATION;
      setSeconds(DURATION);
      setFinishedTimer(false);
    }
    target.current = Date.now() + remaining.current * 1000;
    setRunning(true);
  };
  const pauseTimer = () => {
    remaining.current = Math.max(0, Math.ceil((target.current - Date.now()) / 1000));
    setSeconds(remaining.current);
    setRunning(false);
  };
  const resetTimer = () => {
    setRunning(false);
    setSeconds(DURATION);
    remaining.current = DURATION;
    setFinishedTimer(false);
  };
  const saveAndAdvance = () => {
    if (!finishedTimer || !validCount(entry)) return;
    const updated = [...counts];
    updated[round] = String(Number(entry));
    setCounts(updated);
    if (round === STEPS.length - 1) {
      setShowResults(true);
    } else {
      setRound(round + 1);
      setEntry('');
      resetTimer();
    }
  };
  const restartAll = () => {
    setRunning(false);
    setRound(0);
    setSeconds(DURATION);
    remaining.current = DURATION;
    setFinishedTimer(false);
    setCounts(['', '', '']);
    setEntry('');
    setShowResults(false);
  };

  return <div className="cs-page">
    <header className="cs-hero"><div className="cs-width">
      <span className="cs-eyebrow">KANBAN FLOW LAB · A HANDS-ON LEARNING EXPERIENCE</span>
      <h1>Context Switching <em>&amp; the Brain</em></h1>
      <p>What does changing direction do to our ability to finish? Try three short writing rounds, see your own results, and connect the experience to the way teams work.</p>
      <div className="cs-actions"><a href="#home">← Back to Kanban Flow Lab</a><a href="#data-and-story">Explore flow metrics →</a></div>
    </div></header>
    <main className="cs-width cs-content">
      <section className="cs-panel cs-intro">
        <span className="cs-eyebrow">THE CHALLENGE</span>
        <h2>Three minutes. One useful question.</h2>
        <p>Grab a pen and paper. You will complete three separate <strong>60-second rounds</strong>. Each timer is controlled on this page. After each round, enter how many correct entries you wrote. Your results stay on your device.</p>
        <div className="cs-round-cards">
          {STEPS.map((step, i) => <div className={`cs-round-card ${i === round && !showResults ? 'cs-active' : ''}`} key={step.name}>
            <span>{step.name}</span><strong>{step.heading}</strong>
            <small>{counts[i] !== '' ? `${counts[i]} recorded` : i < round ? 'Completed' : i === round && !showResults ? 'Current round' : 'Not started'}</small>
          </div>)}
        </div>
      </section>

      {!showResults ? <section className="cs-panel cs-live" aria-label="Current exercise round">
        <div className="cs-live-top"><div><span className="cs-eyebrow">{current.name} OF 3</span><h2>{current.heading}</h2></div><span className="cs-length">60 seconds</span></div>
        <p className="cs-instruction">{current.instruction}</p><p className="cs-note">{current.measure} Accuracy matters more than rushing.</p>
        <div className="cs-clock"><strong role="timer" aria-label={`${seconds} seconds remaining`}>{asClock(seconds)}</strong><div className="cs-clock-track"><div style={{width: `${(seconds / DURATION) * 100}%`}} /></div><div className="cs-timer-buttons">
          {!running && !finishedTimer && <button type="button" onClick={startTimer}>{seconds === DURATION ? 'Start 60-second round' : 'Resume timer'}</button>}
          {running && <button type="button" onClick={pauseTimer}>Pause timer</button>}
          <button type="button" className="cs-quiet" onClick={resetTimer}>Reset timer</button>
        </div></div>
        <div className="cs-after-round">
          {finishedTimer ? <p className="cs-done" role="status">Time is up. Count your correct entries and enter the result.</p> : <p className="cs-muted">The count field becomes available when this round finishes.</p>}
          <label htmlFor="cs-count"><strong>{current.input}</strong><input id="cs-count" type="number" inputMode="numeric" min="0" max={MAX_COUNT} step="1" disabled={!finishedTimer} value={entry} onChange={event => setEntry(event.target.value)} placeholder={current.placeholder} /></label>
          <button type="button" onClick={saveAndAdvance} disabled={!finishedTimer || !validCount(entry)}>{round < 2 ? 'Save result · Next round →' : 'See my results →'}</button>
          {finishedTimer && entry !== '' && !validCount(entry) && <p className="cs-warning">Enter a whole number from 0 to {MAX_COUNT}.</p>}
        </div>
      </section> : <section className="cs-panel cs-results" aria-label="Your results">
        <span className="cs-eyebrow">YOUR RESULTS · ALL THREE ROUNDS COMPLETE</span>
        <h2>What did switching cost in this exercise?</h2>
        <div className="cs-result-cards"><div><span>Numbers</span><strong>{counts[0]}</strong><small>correct numbers</small></div><div><span>Letters</span><strong>{counts[1]}</strong><small>correct letters</small></div><div><span>Switching</span><strong>{counts[2]}</strong><small>correct pairs</small></div></div>
        {estimate ? <div className="cs-insight"><div className="cs-number">{estimate.gap.toFixed(0)}%</div><div><span className="cs-eyebrow">ESTIMATED OUTPUT GAP</span><h3>Less output while alternating</h3><p>Based on your separate writing rates, a simplified baseline predicts <strong>{estimate.baseline.toFixed(1)} complete pairs</strong> per minute. You completed <strong>{estimate.pairs} pairs</strong> in the switching round.</p>{estimate.faster && <p>Your alternating result exceeded this model's baseline, so the displayed gap is 0%. This does not prove switching improved performance.</p>}</div></div> : <div className="cs-insight"><strong>No percentage calculated.</strong><p>At least one entry was zero. To estimate a comparison, the separate number and letter counts must both be greater than zero.</p></div>}
        <details className="cs-math"><summary>How is the percentage calculated?</summary><p>Expected pairs/minute = (Numbers × Letters) ÷ (Numbers + Letters).</p><p>Estimated output gap = max(0, [1 − Actual alternating pairs ÷ Expected pairs] × 100%). The result is capped at 100%.</p><p>This model assumes the two separate writing rates simply combine. It does not isolate the actual time or brain energy lost to switching. The rounds involve different writing demands, plus learning and possible errors.</p></details>
        <button type="button" className="cs-quiet" onClick={restartAll}>Try the exercise again</button>
      </section>}

      <section className="cs-panel cs-science">
        <span className="cs-eyebrow">WHAT THE RESEARCH TELLS US</span><h2>Switching requires mental reorientation.</h2>
        <p>When we move between tasks, we may need to shift goals and activate a different set of rules. Experimental studies find that switching can slow responses compared with repeating the same task.</p>
        <div className="cs-fact-grid"><div><strong>A few tenths of a second</strong><p>Switch costs can be small on an individual transition, but repeated changes can add up. This is a general illustration, not a prediction for your exercise.</p><a href="https://www.apa.org/topics/research/multitasking" target="_blank" rel="noreferrer">American Psychological Association ↗</a></div><div><strong>Even predictable switches</strong><p>Experiments found that people can still be slower when switching tasks—even when the sequence of switches is known in advance.</p><a href="https://ora.ox.ac.uk/objects/uuid:6180113d-b831-419b-8716-46652110880d" target="_blank" rel="noreferrer">Rogers &amp; Monsell (1995) ↗</a></div><div><strong>Task complexity matters</strong><p>Researchers found switching-time costs increased as the rules became more complex; cues could reduce some of the cost.</p><a href="https://pubmed.ncbi.nlm.nih.gov/11518143/" target="_blank" rel="noreferrer">Rubinstein, Meyer &amp; Evans (2001) ↗</a></div></div>
        <p className="cs-disclaimer"><strong>Important:</strong> The percentage above comes from your own simplified writing exercise, not from neuroscience research. It is not a cognitive score or a scientifically measured percentage of wasted effort.</p>
      </section>
      <section className="cs-panel cs-takeaway"><span className="cs-eyebrow">CONNECT IT TO THE WAY WE WORK</span><h2>Stop starting. Start finishing.</h2><p>In real work, frequent interruptions, changing priorities, and too many active items can make it harder to complete valuable work. The lesson isn't that we must never switch tasks. It's to be intentional about when we switch and whether the change helps the work move forward.</p><div className="cs-questions"><div>What pulled your attention away during the switching round?</div><div>Where does something similar happen in your team?</div><div>What could we finish before starting something else?</div></div><p>Start with what you observed. Choose one small improvement, and see whether it helps. <a href="#flow-assessment">Explore the Flow Assessment →</a></p></section>
      <footer className="cs-footer">Kanban Flow Lab · <a href="https://kanbanflowlab.com">kanbanflowlab.com</a> · Leadership through experimentation</footer>
    </main>
  </div>;
}
