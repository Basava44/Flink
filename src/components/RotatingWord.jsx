import { useEffect, useState } from "react";

function RotatingWord({ words, interval = 2000, className = "" }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [words.length, interval]);

  // key change remounts the span so the in/out cycle (same length as interval) replays
  return (
    <span key={index} className={`inline-block motion-safe:animate-word-cycle ${className}`}>
      {words[index]}
    </span>
  );
}

export default RotatingWord;
