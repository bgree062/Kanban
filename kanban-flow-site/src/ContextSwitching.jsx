import React, { useEffect, useMemo, useRef, useState } from 'react';
import './context-switching.css';

const DURATION = 60;
const STEPS = [
  {
    heading: 'Numbers',
    name: 'Round 1',
    instruction: 'Write 0–9, then repeat 0–9 until the timer ends.',
    measure: 'Count each correctly written digit. Every digit is one character.',
    input: 'Numbers written',
    placeholder: 'e.g., 48',
  },
  {
    heading: 'Letters',
    name: 'Round 2',
    instruction: 'Write A–Z, then start again at A until the timer ends.',
    measure: 'Count each correctly written letter. Every letter is one character.',
    input: 'Letters written',
    placeholder: 'e.g., 52',
  },
  {
    heading: 'Switching',
    name: 'Round 3',
    instruction: 'Alternate one digit and one letter: 0A 1B 2C 3D … 9J 0K 1L … . Restart digits at 0 after 9 and letters at A after Z, independently.',
    measure: 'Count complete digit–letter pairs. Every pair contains TWO written characters: one digit and one letter. If you wrote 0A 1B 2C 3D, enter 4 pairs = 8 characters.',
    input: 'Complete digit–letter pairs written',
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
  const baselinePairs = numbers * letters / (numbers + letters);
  const baselineCharacters = baselinePairs * 2;
  const actualCharacters = pairs * 2;
  const rawGap = (1 - actualCharacters / baselineCharacters) * 100;
  return { baselinePairs, baselineCharacters, actualCharacters, digits: pairs, letters: pairs, pairs, gap: Math.max(0, Math.min(100, rawGap)), faster: actualCharacters > baselineCharacters };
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
        <span className="cs-eyebrow">THE EXPERIMENT</span>
        <h2>The Experiment: Three rounds. One useful question.</h2>
        <p>Grab a pen and paper. You will complete three separate <strong>60-second rounds</strong>. Each timer is controlled on this page. After each round, record how many correct digits, letters, or complete pairs you wrote. Each digit and letter counts as one character. Your results stay on your device.</p>
        <div className="cs-round-cards">
          {STEPS.map((step, i) => <div className={`cs-round-card ${i === round && !showResults ? 'cs-active' : ''}`} key={step.name}>
            <span>{step.name}</span><strong>{step.heading}</strong>
            <small>{counts[i] !== '' ? `${counts[i]} recorded` : i < round ? 'Completed' : i === round && !showResults ? 'Current round' : 'Not started'}</small>
          </div>)}
        </div>
      </section>

      {!showResults ? <section className="cs-panel cs-live" aria-label="Current exercise round">
        <div className="cs-live-top"><div><span className="cs-eyebrow">{current.name} OF 3</span><h2>{current.heading}</h2></div><span className="cs-length">60 seconds</span></div>
        <p className="cs-instruction">{current.instruction}</p><p className="cs-note">{current.measure} Accuracy matters more than rushing.</p>{round === 2 && <div className="cs-pair-example"><strong>Example: 0A 1B 2C 3D</strong><span>4 digits + 4 letters = <b>8 characters delivered</b></span><small>Enter 4 complete pairs in the result field. The page counts 8 characters automatically.</small></div>}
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
        <h2>How much did you deliver while switching?</h2>
        <div className="cs-result-cards"><div><span>Numbers round</span><strong>{counts[0]}</strong><small>digit characters</small></div><div><span>Letters round</span><strong>{counts[1]}</strong><small>letter characters</small></div><div><span>Alternating round</span><strong>{Number(counts[2]) * 2}</strong><small>total characters ({counts[2]} pairs)</small></div></div>
        {estimate ? <div className="cs-insight"><div className="cs-number">{estimate.gap.toFixed(0)}%</div><div><span className="cs-eyebrow">ESTIMATED OUTPUT GAP</span><h3>Estimated difference in output</h3><p>Based on your two single-task writing rates, a simplified one-minute focused baseline predicts <strong>{estimate.baselineCharacters.toFixed(1)} characters</strong> (about {estimate.baselinePairs.toFixed(1)} digit–letter pairs). You actually wrote <strong>{estimate.actualCharacters} characters</strong> during alternating: {estimate.digits} digits and {estimate.letters} letters ({estimate.pairs} complete pairs).</p>{estimate.faster && <p>Your alternating result exceeded this model's baseline, so the displayed gap is 0%. This does not prove switching improved performance.</p>}</div></div> : <div className="cs-insight"><strong>No percentage calculated.</strong><p>At least one entry was zero. To estimate a comparison, the separate number and letter counts must both be greater than zero.</p></div>}
        <details className="cs-math"><summary>How is the percentage calculated?</summary><p>Numbers and letters are each <strong>one character</strong>. In the alternating round, one complete digit–letter pair = <strong>two characters</strong>. Thus 4 pairs = 4 digits + 4 letters = 8 characters.</p><p>Expected focused characters/minute = 2 × (Number count × Letter count) ÷ (Number count + Letter count). This accounts for the time it would take to write both kinds of characters at the two separately observed rates, within the same 60 seconds.</p><p>Actual alternating characters = 2 × Complete pairs. Estimated output gap = max(0, [1 − Actual alternating characters ÷ Expected focused characters] × 100%). The display is capped at 100%.</p><p>This is a classroom model, not a controlled measure of wasted effort or of brain energy. Learning effects, accuracy and differences between tasks also matter. To keep counting simple, an unfinished pair at the timer is not counted.</p></details>
        <button type="button" className="cs-quiet" onClick={restartAll}>Try the exercise again</button>
      </section>}

      <section className="cs-panel cs-science" aria-labelledby="cs-science-title">
        <span className="cs-eyebrow">THE BRAIN SCIENCE · WHY THE EXPERIENCE MATTERS</span>
        <h2 id="cs-science-title">The numbers behind our behavior.</h2>
        <p>When we change tasks, we may need to shift goals, remember where we left off, and activate different rules. Research gives us a reason to examine interruptions and too much work in progress—not a reason to blame people for getting distracted.</p>
        <div className="cs-research-grid">
          <article className="cs-research-card">
            <span className="cs-research-kicker">THE POSSIBLE COST OF REPEATED SWITCHING</span>
            <div className="cs-research-stat">Up to 40%</div>
            <p>Psychologist David Meyer described an upper-end <strong>potential loss of productive time</strong> from frequent task switching, as quoted by the American Psychological Association.</p>
            <div className="cs-time-bar" role="img" aria-label="Illustration of a 40 percent potential switching-cost estimate and 60 percent remaining time"><span className="cs-time-cost"/><span className="cs-time-left"/></div>
            <div className="cs-time-labels"><span>Illustrative upper bound</span><span>Remaining time</span></div>
            <p className="cs-research-caveat">Not a universal measured loss. In lab tasks, individual switch delays are sometimes just tenths of a second; effects vary with the work.</p>
            <a href="https://www.apa.org/topics/research/multitasking" target="_blank" rel="noreferrer">Source: APA · Multitasking: Switching Costs ↗</a>
          </article>
          <article className="cs-research-card">
            <span className="cs-research-kicker">RETURNING TO INTERRUPTED WORK</span>
            <div className="cs-research-stat">23 min 15 sec</div>
            <p>Researcher Gloria Mark cited an average interval <strong>before people returned to the original task</strong> after an interruption.</p>
            <div className="cs-return-graphic" role="img" aria-label="Task A, other activities, then return to Task A"><span>Task A</span><span>Other activities</span><span>Task A</span></div>
            <div className="cs-return-caption">Time before returning—not continuous time spent trying to refocus</div>
            <p className="cs-research-caveat">This figure comes from Mark's interview discussing observational research, not a universal recovery-time measurement or a finding that every interruption wastes 23 minutes.</p>
            <a href="https://www.fastcompany.com/944128/worker-interrupted-cost-task-switching" target="_blank" rel="noreferrer">Source: Gloria Mark interview · Fast Company ↗</a>
          </article>
          <article className="cs-research-card">
            <span className="cs-research-kicker">OUR MENTAL WORKSPACE IS LIMITED</span>
            <div className="cs-research-stat">About 4</div>
            <p>Research reviewed by Nelson Cowan suggests we can actively hold roughly <strong>four chunks of information</strong> under certain conditions. The point isn't that we can handle only four tasks. It's that keeping track of work requires mental effort.</p>
            <div className="cs-memory-example">
              <strong>Imagine you're finishing a work item.</strong>
              <div className="cs-memory-context" aria-label="Examples of information we may need while working">
                <div><span>1</span>What needs to be done</div>
                <div><span>2</span>What you've already tried</div>
                <div><span>3</span>What's blocking progress</div>
                <div><span>4</span>What you'll do next</div>
              </div>
              <div className="cs-memory-event"><strong>An interruption arrives.</strong><span>You shift to another problem, with a different set of details to remember.</span></div>
              <div className="cs-memory-event"><strong>When you return...</strong><span>You may need to reconstruct where you left off before making progress again.</span></div>
            </div>
            <p className="cs-memory-takeaway"><strong>Try this:</strong> Make work visible, capture important details outside your head, reduce unnecessary switching, and finish before starting more where practical.</p>
            <p className="cs-research-caveat">These four examples illustrate task context, not four fixed brain slots. The research does <strong>not</strong> imply a Kanban WIP limit of four.</p>
            <a href="https://pubmed.ncbi.nlm.nih.gov/11515286/" target="_blank" rel="noreferrer">Source: Cowan (2001) · Short-term memory ↗</a>
          </article>
        </div>
        <div className="cs-residue">
          <div className="cs-residue-label">ANOTHER PIECE OF THE STORY</div>
          <h3>Attention residue: unfinished work can follow us.</h3>
          <p>Researcher Sophie Leroy found that when people switch away from an unfinished task, part of their attention can remain with it. That can interfere with performance on what comes next. The problem is not always how many tasks are on a list; it may be how often we have to shift attention before finishing.</p>
          <a href="https://www.sciencedirect.com/science/article/pii/S0749597809000399" target="_blank" rel="noreferrer">Source: Leroy (2009) · Attention residue ↗</a>
        </div>
        <div className="cs-science-bridge"><strong>So what does this mean for a team?</strong><p>Make work visible. Notice interruptions and unfinished work. Limit simultaneous commitments where it helps, protect focus when practical, and discuss the evidence before changing a policy. The goal is not to eliminate every switch—it is to make better choices about when we switch.</p></div>
        <p className="cs-disclaimer"><strong>About your result:</strong> The percentage compares <em>character output in equal 60-second rounds</em> using an estimated focused baseline; it is an illustrative output gap, not a scientifically measured percentage of brain effort lost. The research figures above describe different studies and contexts; they should not be added together or applied directly to your score.</p>
      </section>
      <section className="cs-panel cs-takeaway"><span className="cs-eyebrow">CONNECT IT TO THE WAY WE WORK</span><h2>Stop starting. Start finishing.</h2><p>In real work, frequent interruptions, changing priorities, and too many active items can make it harder to complete valuable work. The lesson isn't that we must never switch tasks. It's to be intentional about when we switch and whether the change helps the work move forward.</p><div className="cs-questions"><div>What pulled your attention away during the switching round?</div><div>Where does something similar happen in your team?</div><div>What could we finish before starting something else?</div></div><p>Start with what you observed. Choose one small improvement, and see whether it helps. <a href="#flow-assessment">Explore the Flow Assessment →</a></p></section>
      <footer className="cs-footer">Kanban Flow Lab · <a href="https://kanbanflowlab.com">kanbanflowlab.com</a> · Leadership through experimentation</footer>
    </main>
  </div>;
}
