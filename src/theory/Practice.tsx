import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useFingerboardAudio } from "../backstage/components/useFingerboardAudio";
import GrandStaff from "./GrandStaff";
import { intervalRows, scoreUrl } from "./pitch";
import {
  answerRows,
  Drill,
  initial,
  keyAnswers,
  nextQuestion,
  scoreDescription,
  Settings,
} from "./questions";

export default function Practice({ type }: { type: Drill }) {
  const [options, setOptions] = useState(initial);
  const [q, setQuestion] = useState(() => nextQuestion(type, initial));
  const [wrong, setWrong] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<"correct" | "revealed" | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const { playNote, audioError } = useFingerboardAudio();
  const keys = type === "keysig";
  const done = !!outcome;
  function advance(settings = options) {
    setQuestion(nextQuestion(type, settings, q));
    setWrong([]);
    setOutcome(null);
  }
  function reset(patch: Partial<Settings> = {}) {
    const settings = { ...options, ...patch };
    setOptions(settings);
    setScore({ correct: 0, total: 0 });
    advance(settings);
  }
  function check(answer?: string) {
    if (done) return;
    const correct = answer === q.answer;
    if (!wrong.length) setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    if (!answer) setOutcome("revealed");
    else if (correct) setOutcome("correct");
    else setWrong([...wrong, answer]);
  }
  const available = keys ? keyAnswers(options, q) : [];
  function answerButton(value: string, title?: string) {
    const missed = wrong.includes(value);
    const shown = done && value === q.answer;
    return (
      <button
        key={value}
        title={title}
        data-status={shown ? "right" : missed ? "wrong" : ""}
        disabled={done || missed}
        onClick={() => check(value)}
      >
        {value}
      </button>
    );
  }
  return (
    <section className="th-practice">
      <div className="th-practice-head">
        <h2>{q.prompt}</h2>
        <div className="th-total" title="Correct on first try">
          <strong>
            {score.correct} / {score.total}
          </strong>
          <span>{score.total ? Math.round((score.correct / score.total) * 100) + "%" : "—"}</span>
          <button
            className="th-reset"
            aria-label="Reset score"
            onClick={() => reset()}
            title="Reset score"
          >
            ↺
          </button>
        </div>
      </div>
      <div className="th-practice-content">
        <div className="th-question">
          <GrandStaff notes={q.notes} fifths={q.fifths} description={scoreDescription(q)} />
          <div className="th-question-tools">
            {!keys && (
              <button
                className="th-play"
                onClick={() => q.notes.forEach((n) => playNote(n.midi, String(n.midi)))}
              >
                <span className="th-triangle" aria-hidden="true" /> Listen
              </button>
            )}
            {done ? (
              <Link to={scoreUrl(q)}>
                Open in notation
                <span className="th-external" aria-hidden="true" />
              </Link>
            ) : (
              <button className="th-text" onClick={() => check()}>
                Show answer
              </button>
            )}
          </div>
          {audioError && <small role="alert">{audioError}</small>}
        </div>
        <div className="th-responses">
          <div className="th-response-label">
            {type === "interval" ? "Quality & number" : keys ? "Tonic" : "Note name"}
          </div>
          <div className="th-answers">
            {type === "interval"
              ? intervalRows.map((row, i) =>
                  options.intervals === "common" && (i === 0 || i === 3) ? null : (
                    <React.Fragment key={i}>
                      {row.map((interval, j) =>
                        interval ? answerButton(interval.code, interval.name) : <span key={j} />,
                      )}
                    </React.Fragment>
                  ),
                )
              : answerRows.map((row, i) =>
                  (!keys && options.notes === "natural" && i !== 1) ||
                  (keys && !row.some((v) => available.includes(v))) ? null : (
                    <React.Fragment key={i}>
                      {row.map((v) =>
                        keys && !available.includes(v) ? <span key={v} /> : answerButton(v),
                      )}
                    </React.Fragment>
                  ),
                )}
          </div>
          <div className="th-feedback">
            <div role="status" className={done ? "th-result" : wrong.length ? "th-missed" : ""}>
              {done ? (
                <>
                  <b>{outcome === "correct" ? "Correct" : "Answer"}</b> · {q.detail}
                </>
              ) : wrong.length ? (
                "Try again. Your first attempt counts toward the score."
              ) : (
                "Choose an answer to check your work."
              )}
            </div>
            {done && (
              <button className="th-primary" onClick={() => advance()}>
                Next →
              </button>
            )}
          </div>
        </div>
      </div>
      <details className="th-options">
        <summary>Exercise settings</summary>
        <div className="th-option-list">
          {!keys && (
            <label>
              Staff range
              <select
                value={options.register}
                onChange={(e) => reset({ register: e.target.value as Settings["register"] })}
              >
                <option value="both">Both clefs</option>
                <option value="treble">Treble</option>
                <option value="bass">Bass</option>
              </select>
            </label>
          )}
          {type === "note" && (
            <label>
              Pitches
              <select
                value={options.notes}
                onChange={(e) => reset({ notes: e.target.value as Settings["notes"] })}
              >
                <option value="chromatic">Naturals, sharps & flats</option>
                <option value="natural">Naturals only</option>
                <option value="keys">In key signatures</option>
              </select>
            </label>
          )}
          {keys && (
            <>
              <label>
                Key type
                <select
                  value={options.tonality}
                  onChange={(e) => reset({ tonality: e.target.value as Settings["tonality"] })}
                >
                  <option value="major">Major</option>
                  <option value="minor">Minor</option>
                  <option value="mixed">Major & minor</option>
                </select>
              </label>
              <label>
                Sharps or flats
                <select value={options.limit} onChange={(e) => reset({ limit: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <option key={i} value={i}>
                      Up to {i}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {type === "interval" && (
            <>
              <label>
                Intervals
                <select
                  value={options.intervals}
                  onChange={(e) => reset({ intervals: e.target.value as Settings["intervals"] })}
                >
                  <option value="all">All qualities</option>
                  <option value="common">Major, minor & perfect</option>
                </select>
              </label>
              <label>
                Key signatures
                <select
                  value={Number(options.signatures)}
                  onChange={(e) => reset({ signatures: e.target.value === "1" })}
                >
                  <option value="1">Up to four sharps or flats</option>
                  <option value="0">No key accidentals</option>
                </select>
              </label>
            </>
          )}
        </div>
        <p>Only your first answer counts. Changing settings starts a new score.</p>
      </details>
    </section>
  );
}
